"""Human reviews (F16). Always kept apart from AI reviews (CLAUDE.md rule 3)."""

from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5, description="1 to 5 stars.")
    text: str = Field(min_length=3, max_length=2000)
    reviewer: str | None = Field(default=None, max_length=60, description="Optional display name.")

    @field_validator("text", "reviewer")
    @classmethod
    def strip(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = " ".join(v.split()) if "\n" not in v else v.strip()
        return v or None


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
