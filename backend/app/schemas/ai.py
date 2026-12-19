"""Schemas for AI-generated content. Every one carries `ai_generated=True`
and the model name, so the UI can label it (CLAUDE.md rule 3)."""

from datetime import datetime

from typing import Literal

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


class AIReview(AIContent):
    """AI critique of one paper (F17), from its abstract. Shown next to human reviews."""

    paper_id: str
    strengths: list[str]
    weaknesses: list[str]
    limitations: list[str]
    evidence: Literal["strong", "moderate", "weak", "unclear"] = Field(
        description="How well the evidence described in the abstract supports the claims."
    )
    evidence_reason: str
    based_on: str = "abstract"


class InsightsRequest(BaseModel):
    q: str = Field(min_length=2, max_length=500)
    paper_ids: list[str] = Field(min_length=2, max_length=12)


class InsightItem(BaseModel):
    """One cross-field insight. `text` carries [n] markers that match `Insights.citations`."""

    title: str
    from_field: str | None = Field(default=None, description="Field the idea comes from, if any.")
    to_field: str | None = Field(default=None, description="Field that could use it, if any.")
    text: str


class Insights(AIContent):
    """Cross-field connections, transferable methods and research gaps (F8),
    built only from the given papers. Every item cites at least one of them."""

    question: str
    connections: list[InsightItem]
    methods: list[InsightItem]
    gaps: list[InsightItem]
    citations: list[Citation]


class TermExplanation(BaseModel):
    term: str = Field(description="The term as it appears in the paper.")
    meaning: str = Field(description="Plain-language meaning, as the paper uses it.")
    equivalents: list[str] = Field(default_factory=list, description="Words the target field uses for the same idea.")
    analogy: str = Field(description="How a reader from the target field can think of it.")


class TermTranslation(AIContent):
    """Terms from one paper explained in the words of another field (F7)."""

    paper_id: str
    to_field: str
    terms: list[TermExplanation]
    based_on: str = "abstract"


class CompareRequest(BaseModel):
    paper_ids: list[str] = Field(min_length=2, max_length=4)


class Comparison(AIContent):
    """AI summary of how 2 to 4 papers differ (F21). [n] markers match `citations`."""

    text: str
    citations: list[Citation]


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    paper_ids: list[str] = Field(min_length=1, max_length=12)
    messages: list[ChatMessage] = Field(min_length=1, max_length=20, description="Oldest first; the last is the user's.")


class ChatReply(AIContent):
    """One assistant turn, answered only from the given papers (F10)."""

    text: str = Field(description="Markdown with [n] markers that match `citations`. Numbers follow `paper_ids`.")
    citations: list[Citation]
    covered: bool = Field(description="False when the papers do not answer the question.")
