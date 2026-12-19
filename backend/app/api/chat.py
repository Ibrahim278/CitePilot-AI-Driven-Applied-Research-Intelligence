"""`POST /chat`: research assistant chat over the user's papers (F10)."""

import asyncio

from fastapi import APIRouter, HTTPException

from app.agent.chat import chat
from app.api.ai_errors import llm_http_error
from app.llm import LLMError
from app.schemas import ChatReply, ChatRequest
from app.sources.lookup import get_paper

router = APIRouter(tags=["ai"])


@router.post("/chat", response_model=ChatReply)
async def chat_turn(req: ChatRequest) -> ChatReply:
    """Send the paper ids and the whole conversation; get the next assistant turn.
    Citation numbers follow the order of the papers that could be loaded."""
    if req.messages[-1].role != "user":
        raise HTTPException(status_code=422, detail="The last message must be the user's.")
    found = await asyncio.gather(*(get_paper(pid) for pid in req.paper_ids), return_exceptions=True)
    papers = [r.paper for r in found if not isinstance(r, BaseException) and r is not None]
    if not papers:
        raise HTTPException(status_code=404, detail="None of the given papers could be loaded.")
    try:
        return await chat(papers, req.messages)
    except LLMError as exc:
        raise llm_http_error(exc) from exc
