"""Paper comparison (F21), with a fake LLM."""

import pytest

from app.agent import compare as compare_mod
from app.llm import LLMError
from tests.test_ai import FakeLLM, _mock_sources, paper


@pytest.fixture
def llm(monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key")
    get_settings.cache_clear()

    def install(*replies: str) -> FakeLLM:
        fake = FakeLLM(*replies)
        monkeypatch.setattr(compare_mod, "get_llm", lambda: fake)
        return fake

    return install


async def test_compare_keeps_real_citations(llm):
    fake = llm("Paper one uses sensors [1]. Paper two uses video [2][7].")
    result = await compare_mod.compare([paper(1), paper(2)])
    assert result.text == "Paper one uses sensors [1]. Paper two uses video [2]."
    assert [c.paper_id for c in result.citations] == ["doi:10.1/1", "doi:10.1/2"]
    assert result.ai_generated and fake.calls[0]["effort"] == "medium"


async def test_compare_needs_two_cited_papers(llm):
    llm("Only one is discussed [1].")
    with pytest.raises(LLMError, match="at least two"):
        await compare_mod.compare([paper(1), paper(2)])


def test_compare_endpoint(client, monkeypatch, llm):
    _mock_sources(monkeypatch)
    results = client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"]
    ids = [r["paper"]["id"] for r in results if r["paper"]["abstract"]][:2]
    llm("A [1]. B [2].")
    resp = client.post("/compare", json={"paper_ids": ids})
    assert resp.status_code == 200, resp.text
    assert len(resp.json()["citations"]) == 2
    assert client.post("/compare", json={"paper_ids": ids[:1]}).status_code == 422
