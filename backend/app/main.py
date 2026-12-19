"""FastAPI entry point: `uvicorn app.main:app --reload`."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api.answer import router as answer_router
from app.api.health import router as health_router
from app.api.papers import router as papers_router
from app.api.reviews import router as reviews_router
from app.api.search import router as search_router
from app.core.config import get_settings


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        description="Where research fields converge.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health_router)
    app.include_router(search_router)
    app.include_router(reviews_router)  # before papers: its routes are more specific
    app.include_router(papers_router)
    app.include_router(answer_router)
    return app


app = create_app()
