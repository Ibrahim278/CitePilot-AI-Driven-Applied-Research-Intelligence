"""Fetch one paper by its QuillVerge id, for the Paper details page."""

import asyncio
from collections.abc import Awaitable

import httpx

from app.db.store import ModelCache
from app.schemas import SearchResult, Source
from app.sources.aggregate import merge_hits, recall, remember
from app.sources.arxiv import ArxivConnector
from app.sources.base import SearchHit, make_client
from app.sources.openalex import OpenAlexConnector
from app.sources.pubmed import PubMedConnector
from app.sources.semantic_scholar import SemanticScholarConnector

openalex = OpenAlexConnector()
semantic_scholar = SemanticScholarConnector()
arxiv = ArxivConnector()
pubmed = PubMedConnector()

# Papers and their metrics, kept for a day so metrics stay fresh but restarts are cheap.
_papers: ModelCache[SearchResult] = ModelCache("paper", SearchResult, max_age=24 * 60 * 60)


def clear_cache() -> None:
    _papers.clear_memory()


def _calls(client: httpx.AsyncClient, paper_id: str) -> dict[Source, Awaitable[SearchHit | None]]:
    """Which sources to ask for this kind of id."""
    kind, _, value = paper_id.partition(":")
    if not value:
        return {}
    if kind == "doi":
        return {
            Source.OPENALEX: openalex.get(client, f"doi:{value}"),
            Source.SEMANTIC_SCHOLAR: semantic_scholar.get(client, f"DOI:{value}"),
        }
    if kind == "pmid":
        return {
            Source.OPENALEX: openalex.get(client, f"pmid:{value}"),
            Source.PUBMED: pubmed.get(client, value),
        }
    if kind == "arxiv":
        return {
            Source.ARXIV: arxiv.get(client, value),
            Source.SEMANTIC_SCHOLAR: semantic_scholar.get(client, f"ARXIV:{value}"),
        }
    if kind == "openalex":
        return {Source.OPENALEX: openalex.get(client, value)}
    if kind == "s2":
        return {Source.SEMANTIC_SCHOLAR: semantic_scholar.get(client, value)}
    return {}


async def get_paper(paper_id: str, client: httpx.AsyncClient | None = None) -> SearchResult | None:
    """A paper seen in a recent search, or fetched from its sources. None if no source has it."""
    seen = recall(paper_id)
    if seen:
        if _papers.get(paper_id) is None:  # keep it across restarts too
            _papers.set(paper_id, seen)
        return seen
    stored = _papers.get(paper_id)
    if stored:
        return stored
    own_client = client is None
    client = client or make_client()
    try:
        calls = _calls(client, paper_id)
        if not calls:
            return None
        outcomes = await asyncio.gather(*calls.values(), return_exceptions=True)
    finally:
        if own_client:
            await client.aclose()
    found = [[hit] for hit in outcomes if isinstance(hit, SearchHit)]
    if not found:
        errors = [o for o in outcomes if isinstance(o, Exception)]
        if errors:
            raise errors[0]
        return None
    merged = merge_hits("", found)[0]
    remember([merged])
    _papers.set(paper_id, merged)
    return merged
