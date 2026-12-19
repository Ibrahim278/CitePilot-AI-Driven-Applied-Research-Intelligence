import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.agent import answer, compare, expand, summarize
from app.insights import discover, terms
from app.citations import network
from app.db.store import get_store
from app.llm.client import get_llm
from app.retrieval import rerank
from app.retrieval.embeddings import get_embedder
from app.reviews import ai_review, public
from app.sources import aggregate, arxiv, lookup, pubmed, semantic_scholar


@pytest.fixture(autouse=True)
def _offline_env(monkeypatch, tmp_path):
    """Keep tests independent of any local .env and of the network."""
    monkeypatch.setenv("ANTHROPIC_API_KEY", "")
    monkeypatch.setenv("SEMANTIC_RERANK", "false")  # no model download in tests
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path}/test.sqlite3")  # fresh DB per test
    for module in (arxiv, pubmed, semantic_scholar):  # no rate-limit waits in tests
        monkeypatch.setattr(module._limiter, "interval", 0)
    monkeypatch.setattr(semantic_scholar, "RETRY_DELAY", 0)
    _reset()
    yield
    _reset()


def _reset() -> None:
    get_settings.cache_clear()
    get_llm.cache_clear()
    get_embedder.cache_clear()
    get_store.cache_clear()
    for module in (answer, compare, network, discover, terms, expand, summarize, rerank, ai_review, public, lookup, aggregate):
        module.clear_cache()


@pytest.fixture
def client() -> TestClient:
    from app.main import create_app

    return TestClient(create_app())
