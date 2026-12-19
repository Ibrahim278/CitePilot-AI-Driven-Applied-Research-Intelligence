"""Terminology translation (F7), with a fake LLM."""

import json

import pytest

from app.agent.summarize import NoAbstractError
from app.insights import terms as terms_mod
from app.llm import LLMError
from app.schemas import Discipline
from tests.test_ai import ABSTRACT, FakeLLM, _mock_sources, paper


@pytest.fixture
def llm(monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key")
    get_settings.cache_clear()

    def install(*replies: str) -> FakeLLM:
        fake = FakeLLM(*replies)
        monkeypatch.setattr(terms_mod, "get_llm", lambda: fake)
        return fake

    return install


async def test_picked_terms_must_appear_in_the_paper(llm):
    fake = llm(json.dumps({"terms": [
        {"term": "resonance frequency", "meaning": "The natural vibration rate.", "equivalents": ["natural frequency"], "analogy": "Like a bridge's natural frequency."},
        {"term": "modal assurance criterion", "meaning": "Not in this paper.", "equivalents": [], "analogy": "x"},
    ]}))
    result = await terms_mod.explain_terms(paper(1), Discipline.CIVIL)
    assert [t.term for t in result.terms] == ["resonance frequency"]
    assert result.terms[0].equivalents == ["natural frequency"]
    assert result.ai_generated and result.to_field == "civil"
    assert "Civil engineering" in fake.calls[0]["prompt"]


async def test_one_named_term(llm):
    fake = llm(json.dumps({"terms": [{"term": "tibia", "meaning": "Shin bone.", "equivalents": [], "analogy": ""}]}))
    result = await terms_mod.explain_terms(paper(1), Discipline.ELECTRICAL, " tibia ")
    assert result.terms[0].analogy == "Shin bone."  # falls back to the meaning
    assert '"tibia"' in fake.calls[0]["prompt"]


async def test_no_abstract_and_empty_reply(llm):
    with pytest.raises(NoAbstractError):
        await terms_mod.explain_terms(paper(1, abstract=None), Discipline.CIVIL)
    llm(json.dumps({"terms": []}))
    with pytest.raises(LLMError):
        await terms_mod.explain_terms(paper(2), Discipline.CIVIL)


def test_terms_endpoint(client, monkeypatch, llm):
    _mock_sources(monkeypatch)
    results = client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"]
    hit = next(r for r in results if r["paper"]["abstract"] and len(r["paper"]["abstract"]) >= 100)
    word = hit["paper"]["title"].split()[0]
    llm(json.dumps({"terms": [{"term": word, "meaning": "m", "equivalents": ["e"], "analogy": "a"}]}))
    resp = client.get(f"/papers/{hit['paper']['id']}/terms", params={"to": "health_care"})
    assert resp.status_code == 200, resp.text
    assert resp.json()["terms"][0]["term"] == word
    assert client.get(f"/papers/{hit['paper']['id']}/terms", params={"to": "other"}).status_code == 422


assert "resonance frequency" in ABSTRACT
