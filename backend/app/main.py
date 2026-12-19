"""FastAPI entry point: `uvicorn app.main:app --reload`."""

import asyncio
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api.answer import router as answer_router
from app.api.chat import router as chat_router
from app.api.compare import router as compare_router
from app.api.health import router as health_router
from app.api.insights import router as insights_router
from app.api.network import router as network_router
from app.api.papers import router as papers_router
from app.api.reviews import router as reviews_router
from app.api.search import router as search_router
from app.core.config import get_settings
from app.retrieval.embeddings import get_embedder

log = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Load the embedding model in the background, so the first search is not slowed
    by the one-time download. The server answers requests while it loads."""
    task = asyncio.create_task(asyncio.to_thread(get_embedder)) if get_settings().semantic_rerank else None
    yield
    if task and not task.done():
        task.cancel()


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        description="Where research fields converge.",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_origin_regex=settings.cors_origin_regex or None,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health_router)
    app.include_router(search_router)
    app.include_router(reviews_router)  # before papers: its routes are more specific
    app.include_router(papers_router)
    app.include_router(answer_router)
    app.include_router(insights_router)
    app.include_router(compare_router)
    app.include_router(network_router)
    app.include_router(chat_router)
    return app


app = create_app()
