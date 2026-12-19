from fastapi import APIRouter
from pydantic import BaseModel

from app import __version__
from app.core.config import get_settings

router = APIRouter(tags=["health"])


class Health(BaseModel):
    status: str
    version: str
    llm_model: str
    llm_configured: bool


@router.get("/health", response_model=Health)
async def health() -> Health:
    settings = get_settings()
    return Health(
        status="ok",
        version=__version__,
        llm_model=settings.llm_model,
        llm_configured=settings.llm_configured,
    )
