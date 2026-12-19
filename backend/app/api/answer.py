"""`POST /answer`: a cited answer built only from papers the user already retrieved."""

import asyncio

from fastapi import APIRouter, HTTPException

from app.agent.answer import answer
from app.api.ai_errors import llm_http_error
from app.llm import LLMError
from app.schemas import Answer, AnswerRequest
from app.sources.lookup import get_paper

router = APIRouter(tags=["ai"])


@router.post("/answer", response_model=Answer)
async def answer_question(req: AnswerRequest) -> Answer:
    """Pass the question and the ids of the top results (usually from `/search`)."""
    found = await asyncio.gather(*(get_paper(pid) for pid in req.paper_ids), return_exceptions=True)
    papers = [r.paper for r in found if not isinstance(r, BaseException) and r is not None]
    if not papers:
        raise HTTPException(status_code=404, detail="None of the given papers could be loaded.")
    try:
        return await answer(req.q, papers)
    except LLMError as exc:
        raise llm_http_error(exc) from exc
