"""Schemas for `GET /search`."""

from pydantic import BaseModel, Field

from app.schemas.paper import Paper, PaperMetrics, Source


class SearchResult(BaseModel):
    """One deduplicated paper, with citation metrics kept per source."""

    paper: Paper
    metrics: list[PaperMetrics] = Field(
        default_factory=list,
        description="One entry per source that reported metrics. Never merged.",
    )
    score: float = Field(description="Relevance score used for ranking (higher is better).")


class SourceStatus(BaseModel):
    """How one source answered this search."""

    source: Source
    ok: bool
    count: int = 0
    error: str | None = None


class SearchResponse(BaseModel):
    query: str
    total: int
    results: list[SearchResult]
    sources: list[SourceStatus]
    took_ms: int
