"""`POST /insights`: cross-field connections, transferable methods and research gaps (F8)."""

import asyncio

from fastapi import APIRouter, HTTPException

from app.api.ai_errors import llm_http_error
from app.insights.discover import discover
from app.llm import LLMError
from app.schemas import Insights, InsightsRequest
from app.sources.lookup import get_paper

router = APIRouter(tags=["ai"])


@router.post("/insights", response_model=Insights)
async def insights(req: InsightsRequest) -> Insights:
    """Pass the question and the ids of papers from `/search`, ideally from several fields."""
    found = await asyncio.gather(*(get_paper(pid) for pid in req.paper_ids), return_exceptions=True)
    papers = [r.paper for r in found if not isinstance(r, BaseException) and r is not None and r.paper.abstract]
    if len(papers) < 2:
        raise HTTPException(status_code=422, detail="Insights need at least two papers with abstracts.")
    try:
        return await discover(req.q, papers)
    except LLMError as exc:
        raise llm_http_error(exc) from exc
