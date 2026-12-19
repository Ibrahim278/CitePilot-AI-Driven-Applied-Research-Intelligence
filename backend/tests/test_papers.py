"""`GET /papers/{id}` and the lookup behind it, with all HTTP mocked."""

import json

import httpx
import pytest

from app.schemas import Source
from app.sources import aggregate, arxiv, lookup, pubmed, semantic_scholar
from tests.test_sources import fixture, handler


@pytest.fixture(autouse=True)
def _fast(monkeypatch):
    for module in (arxiv, pubmed, semantic_scholar):
        monkeypatch.setattr(module._limiter, "interval", 0)
    monkeypatch.setattr(semantic_scholar, "RETRY_DELAY", 0)
    aggregate.clear_cache()
    yield
    aggregate.clear_cache()


def single(request: httpx.Request) -> httpx.Response:
    host, path = request.url.host, request.url.path
    if host == "api.openalex.org" and path.startswith("/works/"):
        key = path.removeprefix("/works/")
        if key in ("doi:10.1000/bridge.2020", "pmid:999"):
            return httpx.Response(200, json=json.loads(fixture("openalex_works.json"))["results"][0])
        return httpx.Response(404)
    if host == "api.semanticscholar.org" and "/paper/" in path:
        if path.endswith("DOI:10.1000/bridge.2020") or path.endswith("ARXIV:2001.00001"):
            return httpx.Response(200, json=json.loads(fixture("semantic_scholar_search.json"))["data"][0])
        return httpx.Response(404)
    if host == "export.arxiv.org":
        assert request.url.params["id_list"] == "2001.00001"
        return handler(request)
    return handler(request)


def mock() -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=httpx.MockTransport(single))


async def test_lookup_by_doi_merges_openalex_and_semantic_scholar():
    r = await lookup.get_paper("doi:10.1000/bridge.2020", client=mock())
    assert r is not None
    assert r.paper.id == "doi:10.1000/bridge.2020"
    assert {m.source for m in r.metrics} == {Source.OPENALEX, Source.SEMANTIC_SCHOLAR}


async def test_lookup_by_arxiv():
    r = await lookup.get_paper("arxiv:2001.00001", client=mock())
    assert r is not None and r.paper.arxiv_id == "2001.00001"
    assert r.paper.id == "doi:10.1000/bridge.2020"


async def test_lookup_by_pmid_uses_pubmed():
    r = await lookup.get_paper("pmid:67890", client=mock())
    assert r is not None and r.paper.title == "Implantable sensors to track fracture healing"


async def test_lookup_unknown():
    assert await lookup.get_paper("doi:10.9/none", client=mock()) is None
    assert await lookup.get_paper("nonsense", client=mock()) is None


async def test_lookup_uses_papers_seen_in_search():
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    results, _ = await aggregate.search_sources("bridge", client=client)

    def fail(request):
        raise AssertionError("should not call any API")

    found = await lookup.get_paper(results[0].paper.id, client=httpx.AsyncClient(transport=httpx.MockTransport(fail)))
    assert found is results[0]
    # Opening it saved it, so it survives a restart without calling a source.
    aggregate.clear_cache()
    lookup.clear_cache()
    again = await lookup.get_paper(results[0].paper.id, client=httpx.AsyncClient(transport=httpx.MockTransport(fail)))
    assert again == results[0]


def test_papers_endpoint(client, monkeypatch):
    monkeypatch.setattr(lookup, "make_client", mock)
    resp = client.get("/papers/doi:10.1000/bridge.2020")
    assert resp.status_code == 200, resp.text
    assert resp.json()["paper"]["title"].startswith("Fibre optic sensors")
    assert client.get("/papers/doi:10.9/none").status_code == 404


def test_papers_endpoint_source_down(client, monkeypatch):
    monkeypatch.setattr(
        lookup, "make_client", lambda: httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(500)))
    )
    assert client.get("/papers/openalex:W1").status_code == 502


async def test_min_citations_filter():
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    results, _ = await aggregate.search_sources("bridge", client=client)
    kept = aggregate.filter_and_sort(results, min_citations=40)
    assert kept and all((aggregate.citation_count(r)[0] or 0) >= 40 for r in kept)
