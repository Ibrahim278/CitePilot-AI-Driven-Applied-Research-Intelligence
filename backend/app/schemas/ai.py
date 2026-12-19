"""Schemas for AI-generated content. Every one carries `ai_generated=True`
and the model name, so the UI can label it (CLAUDE.md rule 3)."""

from datetime import datetime

from pydantic import BaseModel, Field


class AIContent(BaseModel):
    ai_generated: bool = True
    model: str
    generated_at: datetime


class PaperSummary(AIContent):
    """Structured summary of one paper (F5), from its title and abstract only."""

    paper_id: str
    objective: str
    method: str
    results: str
    limitations: str
    based_on: str = Field(default="abstract", description="What text the summary was written from.")


class Citation(BaseModel):
    number: int = Field(description="The [n] marker used in the answer text.")
    paper_id: str
    title: str
    year: int | None = None


class AnswerRequest(BaseModel):
    q: str = Field(min_length=2, max_length=500)
    paper_ids: list[str] = Field(min_length=1, max_length=12)


class Answer(AIContent):
    """Answer to the question built only from the given papers (F6)."""

    question: str
    text: str = Field(description="Markdown with [n] markers that match `citations`.")
    citations: list[Citation]
