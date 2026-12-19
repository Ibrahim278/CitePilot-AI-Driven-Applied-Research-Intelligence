"""`GET /search`: search every source, deduplicate, tag disciplines and rank."""

import time
from typing import Annotated

from fastapi import APIRouter, Query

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
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
) -> SearchResponse:
    started = time.perf_counter()
    results, statuses = await search_sources(q, sources)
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
    )
