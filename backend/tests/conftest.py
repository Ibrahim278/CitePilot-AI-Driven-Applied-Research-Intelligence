import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.agent import answer, expand, summarize
from app.llm.client import get_llm
from app.retrieval import rerank
from app.retrieval.embeddings import get_embedder


@pytest.fixture(autouse=True)
def _offline_env(monkeypatch):
    """Keep tests independent of any local .env and of the network."""
    monkeypatch.setenv("ANTHROPIC_API_KEY", "")
    monkeypatch.setenv("SEMANTIC_RERANK", "false")  # no model download in tests
    _reset()
    yield
    _reset()


def _reset() -> None:
    get_settings.cache_clear()
    get_llm.cache_clear()
    get_embedder.cache_clear()
    for module in (answer, expand, summarize, rerank):
        module.clear_cache()


@pytest.fixture
def client() -> TestClient:
    from app.main import create_app

    return TestClient(create_app())
