"""`GET /papers/{id}`: one paper with its per-source metrics."""

from fastapi import APIRouter, HTTPException

from app.schemas import SearchResult
from app.sources.base import SourceError
from app.sources.lookup import get_paper

router = APIRouter(tags=["papers"])


@router.get("/papers/{paper_id:path}", response_model=SearchResult)
async def paper(paper_id: str) -> SearchResult:
    """`paper_id` is a QuillVerge id such as `doi:10.1000/xyz`, `arxiv:2101.00001` or `pmid:123`."""
    try:
        result = await get_paper(paper_id)
    except SourceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    if result is None:
        raise HTTPException(status_code=404, detail=f"No source has a paper with id {paper_id}.")
    return result
