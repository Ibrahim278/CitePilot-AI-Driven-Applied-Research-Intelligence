"""Source-backed answer with inline citations (F6, RAG).

The model sees only the numbered papers we retrieved. After it answers, any
[n] marker that does not match one of those papers is removed, and only the
papers it actually cited are returned as citations (CLAUDE.md rule 1).
"""

import re
from datetime import datetime, timezone

from app.core.config import get_settings
from app.db.store import ModelCache
from app.llm import LLMError, get_llm, prompts
from app.schemas import Answer, Citation, Paper

_MARKER = re.compile(r"\[(\d+(?:\s*[,;–-]\s*\d+)*)\]")
_cache: ModelCache[Answer] = ModelCache("answer", Answer)


def format_papers(papers: list[Paper], max_chars: int = 3000) -> str:
    blocks = []
    for n, p in enumerate(papers, start=1):
        meta = ", ".join(str(x) for x in (p.year, p.venue) if x)
        fields = ", ".join(d.value for d in p.disciplines)
        blocks.append(
            f"[{n}] {p.title} ({meta}). Fields: {fields}.\n"
            f"Abstract: {(p.abstract or 'No abstract available.')[:max_chars]}"
        )
    return "\n\n".join(blocks)


def _numbers(group: str) -> list[int]:
    """'1, 3' -> [1, 3]; '2-4' -> [2, 3, 4]."""
    out: list[int] = []
    for part in re.split(r"\s*[,;]\s*", group):
        bounds = [int(x) for x in re.split(r"\s*[–-]\s*", part) if x.isdigit()]
        if len(bounds) == 2 and bounds[0] <= bounds[1] <= bounds[0] + 10:
            out.extend(range(bounds[0], bounds[1] + 1))
        else:
            out.extend(bounds)
    return out


def clean_citations(text: str, count: int) -> tuple[str, list[int]]:
    """Rewrite markers as [1][3], drop numbers outside 1..count, return the cited numbers."""
    cited: list[int] = []

    def fix(match: re.Match[str]) -> str:
        valid = [n for n in _numbers(match.group(1)) if 1 <= n <= count]
        cited.extend(valid)
        return "".join(f"[{n}]" for n in dict.fromkeys(valid))

    cleaned = _MARKER.sub(fix, text)
    cleaned = re.sub(r"[ \t]+([.,;])", r"\1", cleaned)
    return cleaned.strip(), sorted(set(cited))


async def answer(question: str, papers: list[Paper]) -> Answer:
    key = " ".join(question.lower().split()) + "|" + "|".join(p.id for p in papers)
    if cached := _cache.get(key):
        return cached
    reply = await get_llm().complete(
        prompts.ANSWER_PROMPT.format(question=question, papers=format_papers(papers)),
        system=prompts.ANSWER_SYSTEM,
        effort="medium",
    )
    text, cited = clean_citations(reply, len(papers))
    if not cited:
        raise LLMError("The answer cited none of the retrieved papers, so it is not shown.")
    result = Answer(
        question=question,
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
