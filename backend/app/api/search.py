"""`GET /search`: expand the question, search every source, merge, rerank and filter."""

import time
from typing import Annotated

from fastapi import APIRouter, Query

from app.agent.expand import expand_query
from app.retrieval.rerank import rerank
from app.schemas import Discipline, SearchResponse, Source
from app.sources.aggregate import SortBy, filter_and_sort, search_sources

router = APIRouter(tags=["search"])


@router.get("/search", response_model=SearchResponse)
async def search(
    q: Annotated[str, Query(min_length=2, max_length=500, description="The research question.")],
    disciplines: Annotated[list[Discipline] | None, Query(description="Keep papers in any of these.")] = None,
    sources: Annotated[list[Source] | None, Query(description="Sources to search (default: all).")] = None,
    sort: SortBy = SortBy.RELEVANCE,
    year_from: int | None = None,
    year_to: int | None = None,
    open_access: bool | None = None,
    min_citations: Annotated[int | None, Query(ge=0)] = None,
    expand: Annotated[bool, Query(description="Add AI-expanded queries per field.")] = True,
    semantic: Annotated[bool, Query(description="Rerank by meaning with local embeddings.")] = True,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
) -> SearchResponse:
    started = time.perf_counter()
    expansion = await expand_query(q) if expand else None
    results, statuses = await search_sources(
        q, sources, extra_queries=expansion.queries if expansion else ()
    )
    reranked = False
    if semantic:
        results, reranked = await rerank(q, results)
    filtered = filter_and_sort(
        results,
        disciplines=disciplines or [],
        year_from=year_from,
        year_to=year_to,
        open_access=open_access,
        min_citations=min_citations,
        sort=sort,
    )
    return SearchResponse(
        query=q,
        total=len(filtered),
        results=filtered[:limit],
        sources=statuses,
        took_ms=int((time.perf_counter() - started) * 1000),
        expansion=expansion,
        reranked=reranked,
    )
