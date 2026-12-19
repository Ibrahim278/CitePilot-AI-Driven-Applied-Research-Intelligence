"""AI summary of differences between 2 to 4 papers (F21), cited like the answer."""

from datetime import datetime, timezone

from app.agent.answer import clean_citations, format_papers
from app.core.config import get_settings
from app.db.store import ModelCache
from app.llm import LLMError, get_llm, prompts
from app.schemas import Citation, Comparison, Paper

_cache: ModelCache[Comparison] = ModelCache("compare", Comparison)


async def compare(papers: list[Paper]) -> Comparison:
    key = "|".join(p.id for p in papers)
    if cached := _cache.get(key):
        return cached
    reply = await get_llm().complete(
        prompts.COMPARE_PROMPT.format(papers=format_papers(papers)),
        system=prompts.COMPARE_SYSTEM,
        effort="medium",
    )
    text, cited = clean_citations(reply, len(papers))
    if len(cited) < 2:
        raise LLMError("The comparison did not cite at least two of the papers, so it is not shown.")
    result = Comparison(
        text=text,
        citations=[
            Citation(number=n, paper_id=papers[n - 1].id, title=papers[n - 1].title, year=papers[n - 1].year)
            for n in cited
        ],
        model=get_settings().llm_model,
        generated_at=datetime.now(timezone.utc),
    )
    _cache.set(key, result)
    return result


def clear_cache() -> None:
    _cache.clear_memory()
