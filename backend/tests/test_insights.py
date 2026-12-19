"""Interdisciplinary insights (F8), with a fake LLM and mocked sources."""

import json

import pytest

from app.insights import discover as discover_mod
from app.llm import LLMError
from tests.test_ai import FakeLLM, _mock_sources, paper


@pytest.fixture
def llm(monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key")
    get_settings.cache_clear()

    def install(*replies: str) -> FakeLLM:
        fake = FakeLLM(*replies)
        monkeypatch.setattr(discover_mod, "get_llm", lambda: fake)
        return fake

    return install


REPLY = {
    "connections": [
        {"title": "Vibration as a health signal", "from_field": "health_care", "to_field": "civil",
         "text": "Both papers read resonance to judge healing or damage [1][2]."},
        {"title": "Uncited idea", "from_field": None, "to_field": None, "text": "No citation here."},
    ],
    "methods": [
        {"title": "Tibia accelerometers for bridges", "from_field": "health_care", "to_field": "rocket",
         "text": "The bone method could suit small bridges [1, 9]."},
    ],
    "gaps": [{"title": "No field trials", "text": "Neither paper tests in the field [2]."}],
}


async def test_discover_keeps_only_grounded_items(llm):
    fake = llm("```json\n" + json.dumps(REPLY) + "\n```")
    result = await discover_mod.discover("How do sensors track damage?", [paper(1), paper(2)])
    assert [i.title for i in result.connections] == ["Vibration as a health signal"]
    method = result.methods[0]
    assert method.text == "The bone method could suit small bridges [1]."
    assert method.from_field == "health_care" and method.to_field is None  # unknown field dropped
    assert result.gaps[0].text == "Neither paper tests in the field [2]."
    assert [c.paper_id for c in result.citations] == ["doi:10.1/1", "doi:10.1/2"]
    assert result.ai_generated
    assert "[1] Paper 1" in fake.calls[0]["prompt"]


async def test_discover_rejects_uncited_reply(llm):
    llm(json.dumps({"connections": [{"title": "x", "text": "nothing cited"}], "methods": [], "gaps": []}))
    with pytest.raises(LLMError, match="cited none"):
        await discover_mod.discover("q?", [paper(1), paper(2)])


async def test_discover_is_cached(llm):
    fake = llm(json.dumps(REPLY))
    papers = [paper(1), paper(2)]
    first = await discover_mod.discover("Same question", papers)
    second = await discover_mod.discover("same   QUESTION", papers)
    assert first == second and len(fake.calls) == 1


def test_insights_endpoint(client, monkeypatch, llm):
    _mock_sources(monkeypatch)
    llm(json.dumps({"connections": [{"title": "Shared", "text": "Both use sensors [1][2]."}], "methods": [], "gaps": []}))
    results = client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"]
    ids = [r["paper"]["id"] for r in results if r["paper"]["abstract"]][:3]
    resp = client.post("/insights", json={"q": "How are bridges monitored?", "paper_ids": ids})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["ai_generated"] and body["connections"][0]["title"] == "Shared"
    assert body["citations"][0]["paper_id"] == ids[0]


def test_insights_endpoint_without_key(client, monkeypatch):
    _mock_sources(monkeypatch)
    results = client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"]
    ids = [r["paper"]["id"] for r in results if r["paper"]["abstract"]][:2]
    assert client.post("/insights", json={"q": "How?", "paper_ids": ids}).status_code == 503


def test_insights_needs_two_papers(client):
    assert client.post("/insights", json={"q": "How?", "paper_ids": ["doi:10.1/1"]}).status_code == 422
