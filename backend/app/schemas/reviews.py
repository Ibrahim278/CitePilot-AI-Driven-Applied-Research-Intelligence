"""Human reviews (F16). Always kept apart from AI reviews (CLAUDE.md rule 3)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5, description="1 to 5 stars.")
    text: str = Field(min_length=3, max_length=2000)
    reviewer: str | None = Field(default=None, max_length=60, description="Optional display name.")

    # mode="before": strip first, so the length check sees the stripped text and
    # a blank review gets a 422 instead of reaching the database.
    @field_validator("text", mode="before")
    @classmethod
    def strip_text(cls, v: object) -> object:
        return v.strip() if isinstance(v, str) else v

    @field_validator("reviewer", mode="before")
    @classmethod
    def strip_reviewer(cls, v: object) -> object:
        if isinstance(v, str):
            return " ".join(v.split()) or None
        return v


class Review(BaseModel):
    id: int
    paper_id: str
    rating: int
    text: str
    reviewer: str | None
    created_at: datetime


class ReviewSummary(BaseModel):
    paper_id: str
    average: float | None
    count: int
    reviews: list[Review]


class PublicReview(BaseModel):
    """A review by others that a source has published (F18). Never AI-generated."""

    source: Literal["crossref", "europe_pmc"]
    kind: Literal["review", "editor_report", "decision", "author_response", "evaluations"]
    title: str
    reviewers: list[str] = Field(default_factory=list)
    date: str | None = Field(default=None, description="YYYY-MM-DD, or shorter if the source is vaguer.")
    url: str = Field(description="Link to the published review.")
    doi: str | None = None
    stage: str | None = Field(default=None, description="For example pre-publication.")


class PublicReviews(BaseModel):
    paper_id: str
    reviews: list[PublicReview]
    sources_checked: list[str]
    fetched_at: datetime
