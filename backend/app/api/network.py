"""`POST /network`: citation links among the papers of a search (F20)."""

from fastapi import APIRouter, HTTPException

from app.citations.network import build_network
from app.schemas.network import Network, NetworkRequest
from app.sources.base import SourceError

router = APIRouter(tags=["analytics"])


@router.post("/network", response_model=Network)
async def network(req: NetworkRequest) -> Network:
    """Pass the ids of up to 60 papers (usually a search's results)."""
    try:
        return await build_network(req.paper_ids)
    except SourceError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
