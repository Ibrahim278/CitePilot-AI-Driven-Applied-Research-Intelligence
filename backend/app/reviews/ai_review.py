"""AI review of one paper (F17): strengths, weaknesses, limitations and how
well the evidence supports the claims, from the abstract only."""

from datetime import datetime, timezone

from app.agent.json_reply import parse_json_object
from app.agent.summarize import NoAbstractError
from app.core.config import get_settings
from app.db.store import ModelCache
from app.llm import LLMError, get_llm, prompts
from app.schemas import AIReview, Paper

EVIDENCE = {"strong", "moderate", "weak", "unclear"}
_cache: ModelCache[AIReview] = ModelCache("ai_review", AIReview)


def _items(value: object) -> list[str]:
    if not isinstance(value, list):
        return []
    return [" ".join(v.split()) for v in value if isinstance(v, str) and v.strip()][:4]


async def ai_review(paper: Paper) -> AIReview:
    if cached := _cache.get(paper.id):
        return cached
    if not paper.abstract or len(paper.abstract) < 100:
        raise NoAbstractError("This paper has no abstract to review.")
    reply = await get_llm().complete(
        prompts.REVIEW_PROMPT.format(
            title=paper.title, venue=paper.venue or "", year=paper.year or "", abstract=paper.abstract[:6000]
        ),
        system=prompts.REVIEW_SYSTEM,
        effort="low",
    )
    data = parse_json_object(reply)
    strengths, weaknesses, limitations = (_items(data.get(k)) for k in ("strengths", "weaknesses", "limitations"))
    if not (strengths and weaknesses):
        raise LLMError("The AI review has no strengths or no weaknesses.")
    evidence = str(data.get("evidence", "")).lower().strip()
    review = AIReview(
        paper_id=paper.id,
        strengths=strengths,
        weaknesses=weaknesses,
        limitations=limitations,
        evidence=evidence if evidence in EVIDENCE else "unclear",
        evidence_reason=str(data.get("evidence_reason") or "Not given.").strip(),
        model=get_settings().llm_model,
        generated_at=datetime.now(timezone.utc),
    )
    _cache.set(paper.id, review)
    return review


def clear_cache() -> None:
    _cache.clear_memory()
