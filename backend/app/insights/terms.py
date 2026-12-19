"""Terminology translation (F7): explain a paper's technical terms in the words of
another field. Terms the model picks must appear in the title or abstract, so it
cannot explain jargon the paper does not use."""

from datetime import datetime, timezone

from app.agent.json_reply import parse_json_object
from app.agent.summarize import NoAbstractError
from app.core.config import get_settings
from app.db.store import ModelCache
from app.llm import LLMError, get_llm, prompts
from app.schemas import Discipline, Paper, TermExplanation, TermTranslation

FIELD_NAMES = {
    Discipline.MECHANICAL: "Mechanical engineering",
    Discipline.CIVIL: "Civil engineering",
    Discipline.ELECTRICAL: "Electrical engineering",
    Discipline.HEALTH_CARE: "Health care",
}
MAX_TERMS = 5
_cache: ModelCache[TermTranslation] = ModelCache("terms", TermTranslation)


def _text(value: object) -> str:
    return " ".join(value.split()) if isinstance(value, str) else ""


async def explain_terms(paper: Paper, to_field: Discipline, term: str | None = None) -> TermTranslation:
    term = " ".join((term or "").split())[:80] or None
    key = f"{paper.id}|{to_field.value}|{(term or '').lower()}"
    if cached := _cache.get(key):
        return cached
    if not paper.abstract or len(paper.abstract) < 100:
        raise NoAbstractError("This paper has no abstract to take terms from.")
    ask = (
        f'Explain this term from the paper: "{term}".'
        if term
        else f"Pick the {MAX_TERMS} technical terms in this paper that a reader from this field is least likely to know, and explain each."
    )
    reply = await get_llm().complete(
        prompts.TERMS_PROMPT.format(
            title=paper.title, abstract=paper.abstract[:6000], to_field=FIELD_NAMES[to_field], ask=ask
        ),
        system=prompts.TERMS_SYSTEM,
        effort="low",
    )
    data = parse_json_object(reply)
    source = f"{paper.title} {paper.abstract}".lower()
    terms: list[TermExplanation] = []
    for item in data.get("terms") if isinstance(data.get("terms"), list) else []:
        if not isinstance(item, dict):
            continue
        name, meaning, analogy = _text(item.get("term")), _text(item.get("meaning")), _text(item.get("analogy"))
        if not name or not meaning:
            continue
        if term is None and name.lower() not in source:
            continue  # not a term this paper uses
        equivalents = [_text(e) for e in item.get("equivalents") or [] if _text(e)][:4]
        terms.append(TermExplanation(term=name, meaning=meaning, equivalents=equivalents, analogy=analogy or meaning))
        if len(terms) == (1 if term else MAX_TERMS):
            break
    if not terms:
        raise LLMError("No usable term explanations came back.")
    result = TermTranslation(
        paper_id=paper.id,
        to_field=to_field.value,
        terms=terms,
        model=get_settings().llm_model,
        generated_at=datetime.now(timezone.utc),
    )
    _cache.set(key, result)
    return result


def clear_cache() -> None:
    _cache.clear_memory()
