"""Fetch one paper by its QuillVerge id, for the Paper details page."""

import asyncio
from collections.abc import Awaitable

import httpx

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
        return seen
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
    per_source = {
        source: [hit]
        for source, hit in zip(calls, outcomes)
        if isinstance(hit, SearchHit)
    }
    if not per_source:
        errors = [o for o in outcomes if isinstance(o, Exception)]
        if errors:
            raise errors[0]
        return None
    merged = merge_hits("", per_source)[0]
    remember([merged])
    return merged
