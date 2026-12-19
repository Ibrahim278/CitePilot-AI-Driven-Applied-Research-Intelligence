"""Semantic Scholar Graph API connector (https://api.semanticscholar.org/api-docs/graph)."""

import asyncio
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import get_settings
from app.schemas import Author, Paper, PaperMetrics, Source
from app.sources import disciplines
from app.sources.base import RateLimiter, SearchHit, SourceError, clean_text, normalize_doi, paper_id

BASE_URL = "https://api.semanticscholar.org/graph/v1"
FIELDS = ",".join(
    [
        "paperId", "externalIds", "title", "abstract", "year", "venue", "authors", "url",
        "isOpenAccess", "fieldsOfStudy", "s2FieldsOfStudy", "citationCount",
        "influentialCitationCount", "referenceCount",
    ]
)

# Keyless access is about 1 request per second, shared by everyone.
_limiter = RateLimiter(1.1)
# The shared keyless pool often answers 429; back off and retry a couple of times.
RETRIES = 2
RETRY_DELAY = 1.5


def _field_labels(item: dict[str, Any]) -> list[str]:
    """Only the S2 classifier's labels. The "external" ones tag every PubMed-indexed
    paper (even bridge engineering in the journal Sensors) as Medicine."""
    return [
        f.get("category", "")
        for f in item.get("s2FieldsOfStudy") or []
        if f.get("source") == "s2-fos-model"
    ]


def parse_paper(item: dict[str, Any], fetched_at: datetime) -> SearchHit:
    ext = item.get("externalIds") or {}
    doi = normalize_doi(ext.get("DOI"))
    arxiv_id = ext.get("ArXiv")
    pmid = str(ext["PubMed"]) if ext.get("PubMed") else None
    title = clean_text(item.get("title")) or "(untitled)"
    abstract = clean_text(item.get("abstract"))
    pid = paper_id(doi=doi, arxiv_id=arxiv_id, pubmed_id=pmid, fallback=f"s2:{item.get('paperId')}")
    paper = Paper(
        id=pid,
        title=title,
        authors=[Author(name=a["name"]) for a in item.get("authors") or [] if a.get("name")],
        year=item.get("year"),
        venue=item.get("venue") or None,
        abstract=abstract,
        url=item.get("url"),
        doi=doi,
        arxiv_id=arxiv_id,
        pubmed_id=pmid,
        disciplines=disciplines.tag(title, abstract, _field_labels(item)),
        open_access=item.get("isOpenAccess"),
        sources=[Source.SEMANTIC_SCHOLAR],
    )
    metrics = PaperMetrics(
        paper_id=pid,
        source=Source.SEMANTIC_SCHOLAR,
        fetched_at=fetched_at,
        citation_count=item.get("citationCount"),
        influential_citation_count=item.get("influentialCitationCount"),
        reference_count=item.get("referenceCount"),
    )
    return SearchHit(paper=paper, metrics=metrics)


class SemanticScholarConnector:
    source = Source.SEMANTIC_SCHOLAR

    @staticmethod
    def _headers() -> dict[str, str]:
        key = get_settings().semantic_scholar_api_key
        return {"x-api-key": key} if key else {}

    async def _get(self, client: httpx.AsyncClient, url: str, params: dict[str, str | int]) -> httpx.Response:
        for attempt in range(RETRIES + 1):
            await _limiter.wait()
            resp = await client.get(url, params=params, headers=self._headers())
            if resp.status_code != 429:
                return resp
            if attempt < RETRIES:
                await asyncio.sleep(RETRY_DELAY * (attempt + 1))
        raise SourceError("Semantic Scholar: rate limited (HTTP 429)")

    async def get(self, client: httpx.AsyncClient, key: str) -> SearchHit | None:
        """One paper by S2 id, or 'DOI:...', 'ARXIV:...', 'PMID:...'. None if not found."""
        try:
            resp = await self._get(client, f"{BASE_URL}/paper/{key}", {"fields": FIELDS})
            if resp.status_code == 404:
                return None
            resp.raise_for_status()
            item = resp.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise SourceError(f"Semantic Scholar: {exc}") from exc
        return parse_paper(item, datetime.now(timezone.utc)) if item.get("title") else None

    async def search(self, client: httpx.AsyncClient, query: str, limit: int) -> list[SearchHit]:
        params: dict[str, str | int] = {"query": query, "limit": min(limit, 100), "fields": FIELDS}
        try:
            resp = await self._get(client, f"{BASE_URL}/paper/search", params)
            resp.raise_for_status()
            data = resp.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise SourceError(f"Semantic Scholar: {exc}") from exc
        fetched_at = datetime.now(timezone.utc)
        return [parse_paper(p, fetched_at) for p in data.get("data") or [] if p.get("title")]
