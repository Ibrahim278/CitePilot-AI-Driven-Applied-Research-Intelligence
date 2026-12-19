"""Interdisciplinary insight discovery (F8).

The model reads the numbered papers the user already retrieved and returns
cross-field connections, transferable methods and research gaps. Any [n]
marker that does not match a paper is removed, and items left without a
citation are dropped, so every insight points to a real retrieved paper
(CLAUDE.md rule 1).
"""

from datetime import datetime, timezone
from typing import Any

from app.agent.answer import clean_citations, format_papers
from app.agent.json_reply import parse_json_object
from app.core.config import get_settings
from app.db.store import ModelCache
from app.llm import LLMError, get_llm, prompts
from app.schemas import Citation, Discipline, InsightItem, Insights, Paper

SECTIONS = ("connections", "methods", "gaps")
MAX_ITEMS = 4
_FIELDS = {d.value for d in Discipline} - {Discipline.OTHER.value}
_cache: ModelCache[Insights] = ModelCache("insights", Insights)


def _field(value: Any) -> str | None:
    return value if isinstance(value, str) and value in _FIELDS else None


def _items(raw: Any, count: int, cited: set[int]) -> list[InsightItem]:
    out: list[InsightItem] = []
    for item in raw if isinstance(raw, list) else []:
        if not isinstance(item, dict):
            continue
        title, text = item.get("title"), item.get("text")
        if not isinstance(title, str) or not isinstance(text, str) or not title.strip():
            continue
        text, numbers = clean_citations(text, count)
        if not numbers:
            continue  # an insight that cites nothing is not grounded, so it is not shown
        cited.update(numbers)
        out.append(
            InsightItem(
                title=title.strip(),
                from_field=_field(item.get("from_field")),
                to_field=_field(item.get("to_field")),
                text=text,
            )
        )
        if len(out) == MAX_ITEMS:
            break
    return out


async def discover(question: str, papers: list[Paper]) -> Insights:
    key = " ".join(question.lower().split()) + "|" + "|".join(p.id for p in papers)
    if cached := _cache.get(key):
        return cached
    reply = await get_llm().complete(
        prompts.INSIGHTS_PROMPT.format(question=question, papers=format_papers(papers, max_chars=1500)),
        system=prompts.INSIGHTS_SYSTEM,
        effort="medium",
    )
    data = parse_json_object(reply)
    cited: set[int] = set()
    sections = {name: _items(data.get(name), len(papers), cited) for name in SECTIONS}
    if not any(sections.values()):
        raise LLMError("The insights cited none of the retrieved papers, so they are not shown.")
    result = Insights(
        question=question,
        **sections,
        citations=[
            Citation(number=n, paper_id=papers[n - 1].id, title=papers[n - 1].title, year=papers[n - 1].year)
            for n in sorted(cited)
        ],
        model=get_settings().llm_model,
        generated_at=datetime.now(timezone.utc),
    )
    _cache.set(key, result)
    return result


def clear_cache() -> None:
    _cache.clear_memory()
