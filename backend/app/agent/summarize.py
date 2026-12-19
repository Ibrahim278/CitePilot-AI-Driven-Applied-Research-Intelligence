"""Structured AI summary of one paper from its abstract (F5)."""

from datetime import datetime, timezone

from app.agent.json_reply import parse_json_object
from app.core.config import get_settings
from app.llm import LLMError, get_llm, prompts
from app.schemas import Paper, PaperSummary

FIELDS = ("objective", "method", "results", "limitations")
_cache: dict[str, PaperSummary] = {}


class NoAbstractError(ValueError):
    """There is no abstract to summarise, and we never summarise from the title alone."""


async def summarize(paper: Paper) -> PaperSummary:
    if paper.id in _cache:
        return _cache[paper.id]
    if not paper.abstract or len(paper.abstract) < 100:
        raise NoAbstractError("This paper has no abstract to summarise.")
    reply = await get_llm().complete(
        prompts.SUMMARY_PROMPT.format(
            title=paper.title,
            venue=paper.venue or "",
            year=paper.year or "",
            abstract=paper.abstract[:6000],
        ),
        system=prompts.SUMMARY_SYSTEM,
        effort="low",
    )
    data = parse_json_object(reply)
    missing = [f for f in FIELDS if not isinstance(data.get(f), str) or not data[f].strip()]
    if missing:
        raise LLMError(f"The summary is missing: {', '.join(missing)}.")
    summary = PaperSummary(
        paper_id=paper.id,
        model=get_settings().llm_model,
        generated_at=datetime.now(timezone.utc),
        **{f: data[f].strip() for f in FIELDS},
    )
    _cache[paper.id] = summary
    return summary


def clear_cache() -> None:
    _cache.clear()
