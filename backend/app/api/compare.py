"""`POST /compare`: AI summary of how 2 to 4 papers differ (F21)."""

import asyncio

from fastapi import APIRouter, HTTPException

from app.agent.compare import compare
from app.api.ai_errors import llm_http_error
from app.llm import LLMError
from app.schemas import CompareRequest, Comparison
from app.sources.lookup import get_paper

router = APIRouter(tags=["ai"])


@router.post("/compare", response_model=Comparison)
async def compare_papers(req: CompareRequest) -> Comparison:
    ids = list(dict.fromkeys(req.paper_ids))
    found = await asyncio.gather(*(get_paper(pid) for pid in ids), return_exceptions=True)
    papers = [r.paper for r in found if not isinstance(r, BaseException) and r is not None and r.paper.abstract]
    if len(papers) < 2:
        raise HTTPException(status_code=422, detail="Comparing needs at least two papers with abstracts.")
    try:
        return await compare(papers)
    except LLMError as exc:
        raise llm_http_error(exc) from exc
