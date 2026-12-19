"""Schemas for `GET /search`."""

from pydantic import BaseModel, Field

from app.schemas.paper import Discipline, Paper, PaperMetrics, Source


class SearchResult(BaseModel):
    """One deduplicated paper, with citation metrics kept per source."""

    paper: Paper
    metrics: list[PaperMetrics] = Field(
        default_factory=list,
        description="One entry per source that reported metrics. Never merged.",
    )
    score: float = Field(description="Relevance score used for ranking (higher is better).")
    similarity: float | None = Field(
        default=None, description="Cosine similarity to the question, when semantic rerank ran."
    )


class SourceStatus(BaseModel):
    """How one source answered this search."""

    source: Source
    ok: bool
    count: int = 0
    error: str | None = None


class QueryExpansion(BaseModel):
    """AI-generated search terms per discipline (F3). Always labelled as AI in the UI."""

    terms: dict[Discipline, list[str]] = Field(default_factory=dict)
    queries: list[str] = Field(default_factory=list, description="Extra queries that were searched.")
    model: str
    ai_generated: bool = True


class SearchResponse(BaseModel):
    query: str
    total: int
    results: list[SearchResult]
    sources: list[SourceStatus]
    took_ms: int
    expansion: QueryExpansion | None = None
    reranked: bool = False
