"""`GET /papers/{id}`: one paper with its per-source metrics."""

from fastapi import APIRouter, HTTPException

from app.agent.summarize import NoAbstractError, summarize
from app.api.ai_errors import llm_http_error
from app.llm import LLMError
from app.schemas import PaperSummary, SearchResult
from app.sources.base import SourceError
from app.sources.lookup import get_paper

router = APIRouter(tags=["papers"])


async def load_paper(paper_id: str) -> SearchResult:
    try:
        result = await get_paper(paper_id)
    except SourceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    if result is None:
        raise HTTPException(status_code=404, detail=f"No source has a paper with id {paper_id}.")
    return result


# Declared before the catch-all `/papers/{id}` route, because ids contain slashes.
@router.get("/papers/{paper_id:path}/summary", response_model=PaperSummary)
async def paper_summary(paper_id: str) -> PaperSummary:
    """AI-generated summary (objective, method, results, limitations) from the abstract."""
    result = await load_paper(paper_id)
    try:
        return await summarize(result.paper)
    except NoAbstractError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except LLMError as exc:
        raise llm_http_error(exc) from exc


@router.get("/papers/{paper_id:path}", response_model=SearchResult)
async def paper(paper_id: str) -> SearchResult:
    """`paper_id` is a QuillVerge id such as `doi:10.1000/xyz`, `arxiv:2101.00001` or `pmid:123`."""
    return await load_paper(paper_id)
