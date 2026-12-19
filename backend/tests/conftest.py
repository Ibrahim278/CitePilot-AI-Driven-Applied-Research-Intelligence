import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.llm.client import get_llm


@pytest.fixture(autouse=True)
def _offline_env(monkeypatch):
    """Keep tests independent of any local .env and of the network."""
    monkeypatch.setenv("ANTHROPIC_API_KEY", "")
    get_settings.cache_clear()
    get_llm.cache_clear()
    yield
    get_settings.cache_clear()
    get_llm.cache_clear()


@pytest.fixture
def client() -> TestClient:
    from app.main import create_app

    return TestClient(create_app())
