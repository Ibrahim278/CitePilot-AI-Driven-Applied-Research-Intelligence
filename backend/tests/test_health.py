def test_health_ok(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["llm_model"] == "claude-opus-5-5"
    assert body["llm_configured"] is False


def test_cors_allows_frontend(client):
    resp = client.get("/health", headers={"Origin": "http://localhost:5173"})
    assert resp.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_allows_configured_origin_and_regex(monkeypatch):
    from fastapi.testclient import TestClient

    from app.core.config import get_settings
    from app.main import create_app

    monkeypatch.setenv("CORS_ORIGINS", "https://quillverge.vercel.app/ , http://localhost:5173")  # trailing slash as typed
    monkeypatch.setenv("CORS_ORIGIN_REGEX", r"https://quillverge-.*\.vercel\.app")
    get_settings.cache_clear()
    with TestClient(create_app()) as api:
        def allowed(origin: str) -> str | None:
            return api.get("/health", headers={"Origin": origin}).headers.get("access-control-allow-origin")

        assert allowed("https://quillverge.vercel.app") == "https://quillverge.vercel.app"
        assert allowed("https://quillverge-git-main-ibrahim.vercel.app") == "https://quillverge-git-main-ibrahim.vercel.app"
        assert allowed("https://evil.example.com") is None
