"""Human reviews and the AI review for one paper (F16, F17).

Registered before the `/papers/{id}` catch-all, because paper ids contain slashes.
"""

from fastapi import APIRouter, HTTPException

from app.agent.summarize import NoAbstractError
from app.api.ai_errors import llm_http_error
from app.api.papers import load_paper
from app.db.store import get_store
from app.llm import LLMError
from app.reviews.ai_review import ai_review
from app.reviews.public import public_reviews
from app.schemas import AIReview, PublicReviews, Review, ReviewIn, ReviewSummary

router = APIRouter(tags=["reviews"])


def _summary(paper_id: str) -> ReviewSummary:
    rows = [Review(**r) for r in get_store().reviews(paper_id)]
    average = round(sum(r.rating for r in rows) / len(rows), 2) if rows else None
    return ReviewSummary(paper_id=paper_id, average=average, count=len(rows), reviews=rows)


@router.get("/papers/{paper_id:path}/reviews", response_model=ReviewSummary)
async def list_reviews(paper_id: str) -> ReviewSummary:
    """Human reviews only. The AI review lives at `/ai-review` and is never mixed in."""
    return _summary(paper_id)


@router.post("/papers/{paper_id:path}/reviews", response_model=ReviewSummary, status_code=201)
async def add_review(paper_id: str, review: ReviewIn) -> ReviewSummary:
    await load_paper(paper_id)  # only real, retrievable papers can be reviewed
    get_store().add_review(paper_id, review.rating, review.text, review.reviewer)
    return _summary(paper_id)


@router.get("/papers/{paper_id:path}/ai-review", response_model=AIReview)
async def get_ai_review(paper_id: str) -> AIReview:
    result = await load_paper(paper_id)
    try:
        return await ai_review(result.paper)
    except NoAbstractError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except LLMError as exc:
        raise llm_http_error(exc) from exc


@router.get("/papers/{paper_id:path}/public-reviews", response_model=PublicReviews)
async def get_public_reviews(paper_id: str) -> PublicReviews:
    """Reviews by others that journals or preprint platforms have published, with links."""
    result = await load_paper(paper_id)
    return await public_reviews(result.paper)
