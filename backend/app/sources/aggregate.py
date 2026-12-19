"""Search every source in parallel, then deduplicate, merge, filter and rank."""

import asyncio
import re
import time
from collections.abc import Iterable, Sequence
from enum import Enum

import httpx

from app.schemas import Discipline, Paper, PaperMetrics, SearchResult, Source, SourceStatus
from app.sources.arxiv import ArxivConnector
from app.sources.base import SearchHit, SourceConnector, make_client, normalize_title, paper_id
from app.sources.openalex import OpenAlexConnector
from app.sources.pubmed import PubMedConnector
from app.sources.semantic_scholar import SemanticScholarConnector

CONNECTORS: dict[Source, SourceConnector] = {
    Source.OPENALEX: OpenAlexConnector(),
    Source.SEMANTIC_SCHOLAR: SemanticScholarConnector(),
    Source.ARXIV: ArxivConnector(),
    Source.PUBMED: PubMedConnector(),
}

# When sorting by citations we read one source at a time, in this order, so
# counts from different sources are never mixed (CLAUDE.md rule 2).
CITATION_SOURCE_ORDER = [Source.OPENALEX, Source.SEMANTIC_SCHOLAR]

RRF_K = 60
CACHE_TTL_SECONDS = 60 * 60


class SortBy(str, Enum):
    RELEVANCE = "relevance"
    CITATIONS = "citations"
    YEAR = "year"


_cache: dict[tuple, tuple[float, list[SearchResult], list[SourceStatus]]] = {}
# Every paper seen in a search, by id, so Paper details opens instantly.
_papers: dict[str, SearchResult] = {}
MAX_REMEMBERED = 5000


def clear_cache() -> None:
    _cache.clear()
    _papers.clear()


def remember(results: list[SearchResult]) -> None:
    for r in results:
        _papers[r.paper.id] = r
    while len(_papers) > MAX_REMEMBERED:
        _papers.pop(next(iter(_papers)))


def recall(paper_id: str) -> SearchResult | None:
    return _papers.get(paper_id)


# ---------------------------------------------------------------- merging


def _keys(paper: Paper) -> list[str]:
    keys = []
    if paper.doi:
        keys.append(f"doi:{paper.doi}")
    if paper.arxiv_id:
        keys.append(f"arxiv:{paper.arxiv_id}")
    if paper.pubmed_id:
        keys.append(f"pmid:{paper.pubmed_id}")
    title = normalize_title(paper.title)
    if len(title) >= 20:  # short titles ("Introduction") are too generic to match on
        keys.append(f"title:{title}")
    return keys


def merge_papers(a: Paper, b: Paper) -> Paper:
    """Fill gaps in `a` from `b`. Identifiers and text come from whichever has them."""
    doi = a.doi or b.doi
    arxiv_id = a.arxiv_id or b.arxiv_id
    pubmed_id = a.pubmed_id or b.pubmed_id
    abstracts = [x for x in (a.abstract, b.abstract) if x]
    disciplines = set(a.disciplines) | set(b.disciplines)
    if len(disciplines) > 1:
        disciplines.discard(Discipline.OTHER)
    return Paper(
        id=paper_id(doi=doi, arxiv_id=arxiv_id, pubmed_id=pubmed_id, fallback=a.id),
        title=a.title,
        authors=a.authors if len(a.authors) >= len(b.authors) else b.authors,
        year=a.year or b.year,
        venue=a.venue if a.venue and a.venue != "arXiv" else (b.venue or a.venue),
        abstract=max(abstracts, key=len) if abstracts else None,
        url=a.url or b.url,
        doi=doi,
        arxiv_id=arxiv_id,
        pubmed_id=pubmed_id,
        disciplines=sorted(disciplines, key=list(Discipline).index),
        open_access=a.open_access if a.open_access is not None else b.open_access,
        sources=list(dict.fromkeys([*a.sources, *b.sources])),
    )


class _Group:
    def __init__(self, hit: SearchHit, score: float) -> None:
        self.paper = hit.paper
        self.metrics: dict[Source, PaperMetrics] = {}
        self.score = score
        self.add_metrics(hit)

    def add_metrics(self, hit: SearchHit) -> None:
        if hit.metrics and hit.metrics.source not in self.metrics:
            self.metrics[hit.metrics.source] = hit.metrics

    def result(self) -> SearchResult:
        metrics = [m.model_copy(update={"paper_id": self.paper.id}) for m in self.metrics.values()]
        return SearchResult(paper=self.paper, metrics=metrics, score=round(self.score, 6))


def _query_terms(query: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", query.lower()) if len(w) > 2}


def _term_overlap(paper: Paper, terms: set[str]) -> float:
    if not terms:
        return 0.0
    text = f"{paper.title} {paper.abstract or ''}".lower()
    return sum(1 for t in terms if t in text) / len(terms)


def merge_hits(query: str, ranked_lists: Iterable[list[SearchHit]]) -> list[SearchResult]:
    """Deduplicate across sources and score with reciprocal rank fusion.

    Each source's own ranking counts; a paper found by several sources ranks
    higher. A small bonus rewards query words in the title and abstract.
    """
    groups: list[_Group] = []
    index: dict[str, _Group] = {}
    for hits in ranked_lists:
        for rank, hit in enumerate(hits):
            rrf = 1.0 / (RRF_K + rank + 1)
            group = next((index[k] for k in _keys(hit.paper) if k in index), None)
            if group is None:
                group = _Group(hit, rrf)
                groups.append(group)
            else:
                group.paper = merge_papers(group.paper, hit.paper)
                group.add_metrics(hit)
                group.score += rrf
            for k in _keys(group.paper):
                index[k] = group
    terms = _query_terms(query)
    for g in groups:
        g.score += 0.01 * _term_overlap(g.paper, terms)
    results = [g.result() for g in groups]
    results.sort(key=lambda r: r.score, reverse=True)
    return results


# ---------------------------------------------------------- filter + sort


def citation_count(result: SearchResult) -> tuple[int | None, Source | None]:
    """Citation count from the first source in CITATION_SOURCE_ORDER that has one."""
    by_source = {m.source: m for m in result.metrics}
    for source in CITATION_SOURCE_ORDER:
        m = by_source.get(source)
        if m and m.citation_count is not None:
            return m.citation_count, source
    return None, None


def filter_and_sort(
    results: list[SearchResult],
    *,
    disciplines: Sequence[Discipline] = (),
    year_from: int | None = None,
    year_to: int | None = None,
    open_access: bool | None = None,
    min_citations: int | None = None,
    sort: SortBy = SortBy.RELEVANCE,
) -> list[SearchResult]:
    wanted = set(disciplines)
    out = [
        r
        for r in results
        if (not wanted or wanted & set(r.paper.disciplines))
        and (year_from is None or (r.paper.year or 0) >= year_from)
        and (year_to is None or (r.paper.year or 9999) <= year_to)
        and (open_access is None or r.paper.open_access == open_access)
        and (not min_citations or (citation_count(r)[0] or 0) >= min_citations)
    ]
    if sort is SortBy.CITATIONS:
        out.sort(key=lambda r: citation_count(r)[0] or -1, reverse=True)
    elif sort is SortBy.YEAR:
        out.sort(key=lambda r: r.paper.year or 0, reverse=True)
    return out


# ------------------------------------------------------------------ search


async def _run(
    connector: SourceConnector, client: httpx.AsyncClient, query: str, limit: int
) -> tuple[list[SearchHit], SourceStatus]:
    try:
        hits = await connector.search(client, query, limit)
        return hits, SourceStatus(source=connector.source, ok=True, count=len(hits))
    except Exception as exc:  # one failing source must not break the search
        return [], SourceStatus(source=connector.source, ok=False, error=str(exc)[:300])


# Extra (AI-expanded) queries go only to OpenAlex: it has no tight rate limit.
EXTRA_QUERY_SOURCE = Source.OPENALEX
EXTRA_QUERY_LIMIT = 10


async def search_sources(
    query: str,
    sources: Sequence[Source] | None = None,
    per_source_limit: int = 25,
    client: httpx.AsyncClient | None = None,
    extra_queries: Sequence[str] = (),
) -> tuple[list[SearchResult], list[SourceStatus]]:
    """Query the chosen sources in parallel. Results are cached for an hour.

    `extra_queries` (from query expansion) are also run on OpenAlex, and their
    hits join the ranking as extra ranked lists.
    """
    chosen = [s for s in (sources or CONNECTORS) if s in CONNECTORS]
    extras = list(extra_queries) if EXTRA_QUERY_SOURCE in chosen else []
    key = (
        " ".join(query.lower().split()),
        tuple(sorted(s.value for s in chosen)),
        per_source_limit,
        tuple(extras),
    )
    cached = _cache.get(key)
    if cached and time.monotonic() - cached[0] < CACHE_TTL_SECONDS:
        return cached[1], cached[2]

    own_client = client is None
    client = client or make_client()
    try:
        outcomes = await asyncio.gather(
            *(_run(CONNECTORS[s], client, query, per_source_limit) for s in chosen),
            *(_run(CONNECTORS[EXTRA_QUERY_SOURCE], client, q, EXTRA_QUERY_LIMIT) for q in extras),
        )
    finally:
        if own_client:
            await client.aclose()

    main, extra = outcomes[: len(chosen)], outcomes[len(chosen) :]
    statuses = [status for _, status in main]
    for _, status in extra:  # count expanded-query hits in OpenAlex's status
        for st in statuses:
            if st.source is EXTRA_QUERY_SOURCE and status.ok:
                st.count += status.count
    results = merge_hits(query, [hits for hits, _ in outcomes])
    remember(results)
    if any(st.ok for st in statuses):  # do not cache a total failure
        _cache[key] = (time.monotonic(), results, statuses)
    return results, statuses
