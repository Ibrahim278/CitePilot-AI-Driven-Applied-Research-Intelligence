"""Query expansion, semantic rerank, summaries and cited answers, with a fake LLM."""

import json

import httpx
import numpy as np
import pytest

from app.agent import answer as answer_mod
from app.agent import expand as expand_mod
from app.agent import summarize as summarize_mod
from app.reviews import ai_review as ai_review_mod
from app.agent.json_reply import parse_json_object
from app.core.config import get_settings
from app.llm import LLMError
from app.retrieval import rerank as rerank_mod
from app.schemas import Discipline, Paper, SearchResult
from app.sources import aggregate, arxiv, lookup, pubmed, semantic_scholar
from tests.test_sources import handler

ABSTRACT = (
    "We placed accelerometers on the tibia of 40 patients and measured resonance frequency "
    "during healing. Frequency rose as the fracture healed and matched X-ray scores."
)


class FakeLLM:
    def __init__(self, *replies: str) -> None:
        self.replies = list(replies)
        self.calls: list[dict] = []

    async def complete(self, prompt: str, *, system: str | None = None, effort: str | None = None) -> str:
        self.calls.append({"prompt": prompt, "system": system, "effort": effort})
        if not self.replies:
            raise LLMError("no more replies")
        return self.replies.pop(0)


@pytest.fixture
def llm_on(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key")
    get_settings.cache_clear()

    def install(*replies: str) -> FakeLLM:
        fake = FakeLLM(*replies)
        for module in (expand_mod, summarize_mod, answer_mod, ai_review_mod):
            monkeypatch.setattr(module, "get_llm", lambda: fake)
        return fake

    return install


@pytest.fixture(autouse=True)
def _fast(monkeypatch):
    for module in (arxiv, pubmed, semantic_scholar):
        monkeypatch.setattr(module._limiter, "interval", 0)
    aggregate.clear_cache()
    yield
    aggregate.clear_cache()


def paper(n: int, abstract: str | None = ABSTRACT) -> Paper:
    return Paper(id=f"doi:10.1/{n}", title=f"Paper {n}", abstract=abstract, year=2020 + n, doi=f"10.1/{n}")


# ------------------------------------------------------------------ helpers


def test_parse_json_object_handles_fences_and_prose():
    assert parse_json_object('Sure!\n```json\n{"a": 1}\n```') == {"a": 1}
    assert parse_json_object('Here: {"a": {"b": 2}} done') == {"a": {"b": 2}}
    with pytest.raises(LLMError):
        parse_json_object("no json here")
    with pytest.raises(LLMError):
        parse_json_object("{not: valid}")


def test_clean_citations_drops_unknown_numbers():
    text, cited = answer_mod.clean_citations("A [1]. B [2, 7]. C [9]. D [1-3].", 3)
    assert text == "A [1]. B [2]. C. D [1][2][3]."
    assert cited == [1, 2, 3]


# ---------------------------------------------------------------- expansion


async def test_expansion_off_without_key():
    assert await expand_mod.expand_query("bone fracture sensors") is None


async def test_expansion_cleans_and_caches(llm_on):
    reply = json.dumps(
        {
            "terms": {
                "mechanical": ["vibration analysis", "modal testing", "", 5],
                "civil": [],
                "electrical": ["accelerometer"],
                "health_care": ["fracture healing"],
                "other": ["ignored"],
            },
            "queries": ["bone vibration fracture healing", "Bone fracture sensors", "x", "q4", "q5"],
        }
    )
    fake = llm_on(reply)
    exp = await expand_mod.expand_query("Bone fracture sensors")
    assert exp is not None and exp.ai_generated and exp.model == "claude-opus-5-5"
    assert exp.terms[Discipline.MECHANICAL] == ["vibration analysis", "modal testing"]
    assert Discipline.CIVIL not in exp.terms and Discipline.OTHER not in exp.terms
    # The original question and too-short items are dropped; at most 3 queries.
    assert exp.queries == ["bone vibration fracture healing", "q4", "q5"]
    assert fake.calls[0]["effort"] == "low"
    assert await expand_mod.expand_query("bone  fracture sensors") is exp
    assert len(fake.calls) == 1


async def test_expansion_failure_returns_none(llm_on):
    llm_on("not json")
    assert await expand_mod.expand_query("bridge") is None


# ------------------------------------------------------------------- rerank


class FakeEmbedder:
    """Embeds by counting a few words, so similarity is predictable."""

    WORDS = ["bone", "fracture", "bridge", "concrete"]

    def embed(self, texts):
        rows = np.array([[t.lower().count(w) for w in self.WORDS] for t in texts], dtype=np.float32) + 1e-3
        return rows / np.linalg.norm(rows, axis=1, keepdims=True)


def result(n: int, title: str, score: float) -> SearchResult:
    return SearchResult(paper=Paper(id=f"x:{n}", title=title), score=score)


def test_rerank_prefers_meaning_over_source_rank():
    results = [
        result(1, "Concrete bridge corrosion", 0.05),
        result(2, "Bone fracture healing", 0.01),
    ]
    out = rerank_mod.rerank_sync("bone fracture", results, FakeEmbedder())
    assert [r.paper.id for r in out] == ["x:2", "x:1"]
    assert out[0].similarity > out[1].similarity


def test_rerank_embeds_only_the_top_results(monkeypatch):
    monkeypatch.setattr(rerank_mod, "RERANK_TOP", 2)
    embedded: list[str] = []

    class Recording(FakeEmbedder):
        def embed(self, texts):
            embedded.extend(texts)
            return super().embed(texts)

    results = [
        result(1, "Concrete bridge corrosion", 0.05),
        result(2, "Bone fracture healing", 0.04),
        result(3, "Bone fracture fixation", 0.01),
    ]
    out = rerank_mod.rerank_sync("bone fracture", results, Recording())
    assert [r.paper.id for r in out] == ["x:2", "x:1", "x:3"]
    assert out[2].similarity is None and out[2].score < out[1].score
    assert len(embedded) == 3  # two papers plus the query
    assert all(len(t) <= rerank_mod.TEXT_CHARS for t in embedded)


async def test_rerank_off_by_default_in_tests():
    results = [result(1, "a", 1.0)]
    assert await rerank_mod.rerank("q", results) == (results, False)


# ---------------------------------------------------------------- summaries


async def test_summary(llm_on):
    fake = llm_on(
        'Here you go: {"objective": "Track healing.", "method": "Accelerometers on 40 patients.",'
        ' "results": "Frequency rose with healing.", "limitations": "Not stated in the abstract."}'
    )
    s = await summarize_mod.summarize(paper(1))
    assert s.ai_generated and s.paper_id == "doi:10.1/1" and s.based_on == "abstract"
    assert s.method == "Accelerometers on 40 patients."
    assert ABSTRACT in fake.calls[0]["prompt"]
    assert await summarize_mod.summarize(paper(1)) is s


async def test_summary_needs_an_abstract(llm_on):
    llm_on()
    with pytest.raises(summarize_mod.NoAbstractError):
        await summarize_mod.summarize(paper(2, abstract=None))


async def test_summary_missing_field(llm_on):
    llm_on('{"objective": "x", "method": "y", "results": ""}')
    with pytest.raises(LLMError, match="results, limitations"):
        await summarize_mod.summarize(paper(3))


# ------------------------------------------------------------------- answer


async def test_answer_keeps_only_real_citations(llm_on):
    fake = llm_on("Vibration tracks healing [1]. Bridges use the same idea [2][5].")
    papers = [paper(1), paper(2)]
    a = await answer_mod.answer("How do sensors track fractures?", papers)
    assert a.text == "Vibration tracks healing [1]. Bridges use the same idea [2]."
    assert [(c.number, c.paper_id) for c in a.citations] == [(1, "doi:10.1/1"), (2, "doi:10.1/2")]
    assert a.ai_generated
    assert "[1] Paper 1" in fake.calls[0]["prompt"] and "[2] Paper 2" in fake.calls[0]["prompt"]
    assert fake.calls[0]["effort"] == "medium"


async def test_answer_without_citations_is_rejected(llm_on):
    llm_on("I think sensors are great.")
    with pytest.raises(LLMError, match="cited none"):
        await answer_mod.answer("q?", [paper(1)])


# ---------------------------------------------------------------- endpoints


def _mock_sources(monkeypatch, seen: list[str] | None = None):
    def h(request: httpx.Request) -> httpx.Response:
        if seen is not None and request.url.host == "api.openalex.org":
            seen.append(request.url.params.get("search", ""))
        return handler(request)

    factory = lambda: httpx.AsyncClient(transport=httpx.MockTransport(h))  # noqa: E731
    monkeypatch.setattr(aggregate, "make_client", factory)
    monkeypatch.setattr(lookup, "make_client", factory)


def test_search_runs_expanded_queries_on_openalex(client, monkeypatch, llm_on):
    llm_on(json.dumps({"terms": {"civil": ["structural health monitoring"]}, "queries": ["fibre optic strain bridge"]}))
    seen: list[str] = []
    _mock_sources(monkeypatch, seen)
    body = client.get("/search", params={"q": "bridge sensors"}).json()
    assert sorted(seen) == ["bridge sensors", "fibre optic strain bridge"]
    assert body["expansion"]["terms"] == {"civil": ["structural health monitoring"]}
    assert body["expansion"]["ai_generated"] is True
    assert body["reranked"] is False


def test_search_without_key_still_works(client, monkeypatch):
    _mock_sources(monkeypatch)
    body = client.get("/search", params={"q": "bridge sensors"}).json()
    assert body["expansion"] is None and body["results"]


def test_answer_endpoint(client, monkeypatch, llm_on):
    _mock_sources(monkeypatch)
    llm_on("Fibre optic sensors monitor bridges [1].")
    ids = [r["paper"]["id"] for r in client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"][:3]]
    resp = client.post("/answer", json={"q": "How are bridges monitored?", "paper_ids": ids})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["ai_generated"] and body["citations"][0]["paper_id"] == ids[0]


def test_answer_endpoint_without_key(client, monkeypatch):
    _mock_sources(monkeypatch)
    ids = [r["paper"]["id"] for r in client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"][:2]]
    assert client.post("/answer", json={"q": "How?", "paper_ids": ids}).status_code == 503


def test_summary_endpoint(client, monkeypatch, llm_on):
    _mock_sources(monkeypatch)
    llm_on('{"objective": "o", "method": "m", "results": "r", "limitations": "l"}')
    results = client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"]
    with_abstract = next(r for r in results if r["paper"]["abstract"] and len(r["paper"]["abstract"]) >= 100)
    pid = with_abstract["paper"]["id"]
    resp = client.get(f"/papers/{pid}/summary")
    assert resp.status_code == 200, resp.text
    assert resp.json()["objective"] == "o"
    no_abstract = next(r for r in results if not r["paper"]["abstract"])
    assert client.get(f"/papers/{no_abstract['paper']['id']}/summary").status_code == 422
    # The plain paper route still works for ids that contain slashes.
    assert client.get(f"/papers/{pid}").json()["paper"]["id"] == pid


def test_search_survives_llm_failure(client, monkeypatch, llm_on):
    llm_on()  # every call raises LLMError, as after an API error
    _mock_sources(monkeypatch)
    resp = client.get("/search", params={"q": "bridge sensors"})
    assert resp.status_code == 200
    assert resp.json()["expansion"] is None and resp.json()["results"]
    ids = [r["paper"]["id"] for r in resp.json()["results"][:2]]
    failed = client.post("/answer", json={"q": "How?", "paper_ids": ids})
    assert failed.status_code == 502 and failed.json()["detail"].startswith("AI is unavailable")
