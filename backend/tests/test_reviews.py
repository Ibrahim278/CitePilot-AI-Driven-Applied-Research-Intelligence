"""SQLite store, human reviews and the AI review."""

import json

import httpx
import pytest

from app.agent import summarize as summarize_mod
from app.db.store import ModelCache, Store, db_path, get_store
from app.llm import LLMError
from app.reviews import ai_review as ai_review_mod
from app.schemas import Paper, PaperSummary
from app.sources import lookup
from tests.test_ai import ABSTRACT, FakeLLM, _mock_sources, llm_on  # noqa: F401
from tests.test_papers import single

REVIEW_JSON = json.dumps(
    {
        "strengths": ["Clear clinical question.", "Patients, not only phantoms."],
        "weaknesses": ["Small sample of 40."],
        "limitations": ["Single centre."],
        "evidence": "Moderate",
        "evidence_reason": "Results match X-ray scores, but the sample is small.",
    }
)


def test_db_path():
    assert db_path("sqlite:///./x.sqlite3") == "./x.sqlite3"
    assert db_path("sqlite://") == ":memory:"
    with pytest.raises(ValueError):
        db_path("postgresql://x")


def test_store_reviews_and_cache(tmp_path):
    store = Store(str(tmp_path / "s.sqlite3"))
    store.add_review("doi:1", 5, "Great", None)
    store.add_review("doi:1", 2, "Weak", "Sam")
    store.add_review("doi:2", 4, "Fine", None)
    assert [r["rating"] for r in store.reviews("doi:1")] == [2, 5]  # newest first
    assert store.rating_summaries(["doi:1", "doi:2", "doi:3"]) == {"doi:1": (3.5, 2), "doi:2": (4.0, 1)}
    store.cache_set("ns", "k", '{"a": 1}')
    assert store.cache_get("ns", "k") == '{"a": 1}'
    assert store.cache_get("ns", "k", max_age=-1) is None
    # Survives reopening the file.
    again = Store(str(tmp_path / "s.sqlite3"))
    assert len(again.reviews("doi:1")) == 2 and again.cache_get("ns", "k")


def test_model_cache_survives_memory_clear():
    cache: ModelCache[PaperSummary] = ModelCache("t", PaperSummary)
    s = PaperSummary(
        paper_id="p", objective="o", method="m", results="r", limitations="l",
        model="claude-opus-5-5", generated_at="2026-12-19T00:00:00Z",
    )
    cache.set("p", s)
    cache.clear_memory()
    assert cache.get("p") == s
    assert cache.get("missing") is None


async def test_summary_is_persisted(llm_on):  # noqa: F811
    fake = llm_on('{"objective": "o", "method": "m", "results": "r", "limitations": "l"}')
    paper = Paper(id="doi:10.1/x", title="T", abstract=ABSTRACT)
    await summarize_mod.summarize(paper)
    summarize_mod.clear_cache()  # as after a restart
    again = await summarize_mod.summarize(paper)
    assert again.objective == "o" and len(fake.calls) == 1


# -------------------------------------------------------------- AI review


async def test_ai_review(llm_on):  # noqa: F811
    fake = llm_on(REVIEW_JSON)
    r = await ai_review_mod.ai_review(Paper(id="doi:10.1/x", title="T", abstract=ABSTRACT))
    assert r.ai_generated and r.evidence == "moderate" and r.weaknesses == ["Small sample of 40."]
    assert fake.calls[0]["effort"] == "low" and ABSTRACT in fake.calls[0]["prompt"]


async def test_ai_review_needs_strengths_and_weaknesses(llm_on):  # noqa: F811
    llm_on('{"strengths": ["x"], "weaknesses": [], "evidence": "strong"}')
    with pytest.raises(LLMError):
        await ai_review_mod.ai_review(Paper(id="doi:10.1/y", title="T", abstract=ABSTRACT))


async def test_ai_review_unknown_evidence_becomes_unclear(llm_on):  # noqa: F811
    llm_on(REVIEW_JSON.replace("Moderate", "excellent"))
    r = await ai_review_mod.ai_review(Paper(id="doi:10.1/z", title="T", abstract=ABSTRACT))
    assert r.evidence == "unclear"


# --------------------------------------------------------------- endpoints


@pytest.fixture
def papers_mocked(monkeypatch):
    monkeypatch.setattr(lookup, "make_client", lambda: httpx.AsyncClient(transport=httpx.MockTransport(single)))


def test_reviews_endpoints(client, papers_mocked):
    pid = "doi:10.1000/bridge.2020"
    empty = client.get(f"/papers/{pid}/reviews").json()
    assert empty == {"paper_id": pid, "average": None, "count": 0, "reviews": []}
    r1 = client.post(f"/papers/{pid}/reviews", json={"rating": 5, "text": "Clear and useful.", "reviewer": " Ayesha "})
    assert r1.status_code == 201
    r2 = client.post(f"/papers/{pid}/reviews", json={"rating": 2, "text": "Small sample."})
    body = r2.json()
    assert body["count"] == 2 and body["average"] == 3.5
    assert body["reviews"][0]["text"] == "Small sample." and body["reviews"][1]["reviewer"] == "Ayesha"
    # The paper route still answers for the same id.
    assert client.get(f"/papers/{pid}").json()["paper"]["id"] == pid


def test_review_validation(client, papers_mocked):
    pid = "doi:10.1000/bridge.2020"
    assert client.post(f"/papers/{pid}/reviews", json={"rating": 6, "text": "Too many stars"}).status_code == 422
    assert client.post(f"/papers/{pid}/reviews", json={"rating": 3, "text": ""}).status_code == 422
    assert client.post(f"/papers/{pid}/reviews", json={"rating": 3, "text": "     "}).status_code == 422
    ok = client.post(f"/papers/{pid}/reviews", json={"rating": 3, "text": " Fine. ", "reviewer": "   "})
    assert ok.status_code == 201 and ok.json()["reviews"][0] | {"id": 0, "created_at": ""} == {
        "id": 0, "paper_id": pid, "rating": 3, "text": "Fine.", "reviewer": None, "created_at": ""}
    # Unknown papers cannot be reviewed.
    assert client.post("/papers/doi:10.9/none/reviews", json={"rating": 3, "text": "Hmm."}).status_code == 404


def test_ai_review_endpoint(client, papers_mocked, llm_on):  # noqa: F811
    llm_on(REVIEW_JSON)
    pid = "doi:10.1000/bridge.2020"
    # Looked up by DOI, the merged abstract is long enough to review.
    resp = client.get(f"/papers/{pid}/ai-review")
    assert resp.status_code == 200, resp.text
    assert resp.json()["strengths"][0] == "Clear clinical question."


def test_ai_review_endpoint_ok(client, monkeypatch, llm_on):  # noqa: F811
    llm_on(REVIEW_JSON)
    _mock_sources(monkeypatch)
    results = client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"]
    pid = next(r["paper"]["id"] for r in results if len(r["paper"]["abstract"] or "") >= 100)
    resp = client.get(f"/papers/{pid}/ai-review")
    assert resp.status_code == 200, resp.text
    assert resp.json()["ai_generated"] is True
    # Human reviews stay empty: the AI review is never stored as a human one.
    assert client.get(f"/papers/{pid}/reviews").json()["count"] == 0
    assert get_store().reviews(pid) == []
