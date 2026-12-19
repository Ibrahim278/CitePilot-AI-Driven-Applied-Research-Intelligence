"""Expand a question into discipline-specific search terms (F3)."""

import logging

from app.agent.json_reply import parse_json_object
from app.core.config import get_settings
from app.db.store import ModelCache
from app.llm import LLMError, get_llm, prompts
from app.schemas import Discipline, QueryExpansion

log = logging.getLogger(__name__)
_cache: ModelCache[QueryExpansion] = ModelCache("expansion", QueryExpansion)
MAX_QUERIES = 3
MAX_TERMS = 4


def _clean(items: object, limit: int) -> list[str]:
    if not isinstance(items, list):
        return []
    out = []
    for item in items:
        if isinstance(item, str) and 2 <= len(item.strip()) <= 120:
            out.append(" ".join(item.split()))
    return list(dict.fromkeys(out))[:limit]


async def expand_query(question: str) -> QueryExpansion | None:
    """AI search terms per field, or None if the LLM is off or fails (search still works)."""
    settings = get_settings()
    if not (settings.query_expansion and settings.llm_configured):
        return None
    key = " ".join(question.lower().split())
    if cached := _cache.get(key):
        return cached
    try:
        reply = await get_llm().complete(
            prompts.EXPAND_PROMPT.format(question=question),
            system=prompts.EXPAND_SYSTEM,
            effort="low",
        )
        data = parse_json_object(reply)
    except LLMError as exc:
        log.warning("Query expansion failed: %s", exc)
        return None
    raw_terms = data.get("terms") if isinstance(data.get("terms"), dict) else {}
    terms = {
        d: cleaned
        for d in Discipline
        if d is not Discipline.OTHER and (cleaned := _clean(raw_terms.get(d.value), MAX_TERMS))
    }
    queries = [q for q in _clean(data.get("queries"), 10) if q.lower() != key][:MAX_QUERIES]
    expansion = QueryExpansion(terms=terms, queries=queries, model=settings.llm_model)
    _cache.set(key, expansion)
    return expansion


def clear_cache() -> None:
    _cache.clear_memory()
