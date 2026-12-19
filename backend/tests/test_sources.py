"""Source connectors and the search aggregator, with all HTTP mocked."""

import json
from pathlib import Path

import httpx
import pytest

from app.schemas import Discipline, Source
from app.sources import aggregate, arxiv, pubmed, semantic_scholar
from app.sources.arxiv import ArxivConnector
from app.sources.base import SourceError, normalize_doi
from app.sources.openalex import OpenAlexConnector, rebuild_abstract
from app.sources.pubmed import PubMedConnector
from app.sources.semantic_scholar import SemanticScholarConnector

FIXTURES = Path(__file__).parent / "fixtures"


def fixture(name: str) -> str:
    return (FIXTURES / name).read_text()


def handler(request: httpx.Request) -> httpx.Response:
    host, path = request.url.host, request.url.path
    if host == "api.openalex.org":
        return httpx.Response(200, text=fixture("openalex_works.json"))
    if host == "api.semanticscholar.org":
        return httpx.Response(200, text=fixture("semantic_scholar_search.json"))
    if host == "export.arxiv.org":
        return httpx.Response(200, text=fixture("arxiv_feed.xml"))
    if path.endswith("esearch.fcgi"):
        return httpx.Response(200, text=fixture("pubmed_esearch.json"))
    if path.endswith("efetch.fcgi"):
        return httpx.Response(200, text=fixture("pubmed_efetch.xml"))
    return httpx.Response(404)


@pytest.fixture(autouse=True)
def _fast(monkeypatch):
    for module in (arxiv, pubmed, semantic_scholar):
        monkeypatch.setattr(module._limiter, "interval", 0)
    monkeypatch.setattr(semantic_scholar, "RETRY_DELAY", 0)
    aggregate.clear_cache()
    yield
    aggregate.clear_cache()


@pytest.fixture
def mock_client():
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def test_normalize_doi():
    assert normalize_doi("https://doi.org/10.1000/ABC") == "10.1000/abc"
    assert normalize_doi("doi:10.1/x") == "10.1/x"
    assert normalize_doi(None) is None


def test_rebuild_abstract():
    assert rebuild_abstract({"world": [1], "Hello": [0]}) == "Hello world"
    assert rebuild_abstract(None) is None


async def test_openalex(mock_client):
    hits = await OpenAlexConnector().search(mock_client, "bridge sensors", 10)
    assert len(hits) == 2
    p, m = hits[0].paper, hits[0].metrics
    assert p.id == "doi:10.1000/bridge.2020"
    assert p.pubmed_id == "999"
    assert p.abstract == "We monitor concrete bridges with sensors."
    assert p.authors[0].affiliation == "NUST"
    assert p.venue == "Engineering Structures"
    assert Discipline.CIVIL in p.disciplines
    assert m.source == Source.OPENALEX and m.citation_count == 42
    assert [y.year for y in m.citations_by_year] == [2021, 2022]
    assert hits[1].paper.id == "openalex:W222"
    assert Discipline.HEALTH_CARE in hits[1].paper.disciplines


async def test_semantic_scholar(mock_client):
    hits = await SemanticScholarConnector().search(mock_client, "bridge", 10)
    assert hits[0].paper.arxiv_id == "2001.00001"
    assert hits[0].metrics.influential_citation_count == 4
    # "external" field labels are ignored, so the bridge paper is not Health Care.
    assert Discipline.HEALTH_CARE not in hits[0].paper.disciplines
    assert hits[1].paper.id == "pmid:12345"
    assert hits[1].paper.venue is None
    assert Discipline.HEALTH_CARE in hits[1].paper.disciplines


async def test_semantic_scholar_rate_limited():
    client = httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(429)))
    with pytest.raises(SourceError, match="429"):
        await SemanticScholarConnector().search(client, "bridge", 10)


async def test_arxiv(mock_client):
    hits = await ArxivConnector().search(mock_client, "bridge sensors", 10)
    assert len(hits) == 2
    first = hits[0].paper
    assert first.arxiv_id == "2001.00001"
    assert first.doi == "10.1000/bridge.2020"
    assert first.title == "Fibre optic sensors for structural health monitoring of concrete bridges"
    assert first.url == "https://arxiv.org/abs/2001.00001"
    assert first.year == 2020
    assert Discipline.ELECTRICAL in first.disciplines
    assert hits[0].metrics is None


async def test_arxiv_query_uses_and():
    assert arxiv._query("the bridge sensors!") == "all:bridge AND all:sensors"
    assert arxiv._query("bridge sensors", "OR") == "all:bridge OR all:sensors"


async def test_arxiv_falls_back_to_or():
    queries = []

    def h(request):
        q = request.url.params["search_query"]
        queries.append(q)
        if " AND " in q:
            return httpx.Response(200, text='<feed xmlns="http://www.w3.org/2005/Atom"></feed>')
        return httpx.Response(200, text=fixture("arxiv_feed.xml"))

    client = httpx.AsyncClient(transport=httpx.MockTransport(h))
    hits = await ArxivConnector().search(client, "bone fracture sensors", 10)
    assert len(hits) == 2 and len(queries) == 2 and " OR " in queries[1]


async def test_semantic_scholar_retries_after_429():
    calls = {"n": 0}

    def h(request):
        calls["n"] += 1
        if calls["n"] == 1:
            return httpx.Response(429)
        return httpx.Response(200, text=fixture("semantic_scholar_search.json"))

    client = httpx.AsyncClient(transport=httpx.MockTransport(h))
    hits = await SemanticScholarConnector().search(client, "bridge", 10)
    assert len(hits) == 2 and calls["n"] == 2


async def test_pubmed_keeps_relevance_order(mock_client):
    hits = await PubMedConnector().search(mock_client, "fracture sensors", 10)
    assert [h.paper.pubmed_id for h in hits] == ["12345", "67890"]
    frac = hits[1].paper
    assert frac.id == "doi:10.2000/frac.1"
    assert frac.title == "Implantable sensors to track fracture healing"
    assert frac.year == 2018
    assert frac.abstract.startswith("BACKGROUND: Bone fracture")
    assert frac.authors[0].name == "Jane Smith"
    assert hits[0].paper.authors[0].name == "Prosthetics Group"
    assert Discipline.HEALTH_CARE in frac.disciplines


async def test_pubmed_empty():
    client = httpx.AsyncClient(
        transport=httpx.MockTransport(
            lambda r: httpx.Response(200, json={"esearchresult": {"idlist": []}})
        )
    )
    assert await PubMedConnector().search(client, "nothing", 10) == []


async def test_search_dedupes_and_keeps_metrics_per_source(mock_client):
    results, statuses = await aggregate.search_sources("bridge sensors", client=mock_client)
    assert all(s.ok for s in statuses)
    bridge = [r for r in results if r.paper.doi == "10.1000/bridge.2020"]
    assert len(bridge) == 1, "same DOI from three sources must merge into one paper"
    r = bridge[0]
    assert set(r.paper.sources) == {Source.OPENALEX, Source.SEMANTIC_SCHOLAR, Source.ARXIV}
    assert r.paper.arxiv_id == "2001.00001" and r.paper.pubmed_id == "999"
    assert len(r.paper.authors) == 3
    assert {m.source: m.citation_count for m in r.metrics} == {
        Source.OPENALEX: 42,
        Source.SEMANTIC_SCHOLAR: 50,
    }
    assert all(m.paper_id == r.paper.id for m in r.metrics)
    assert results[0] is r, "found by three sources, so it ranks first"
    # The prosthetic paper (PubMed + Semantic Scholar, by PMID) also merges.
    assert len([x for x in results if x.paper.pubmed_id == "12345"]) == 1
    # Every paper has at least one discipline.
    assert all(x.paper.disciplines for x in results)


async def test_failing_source_does_not_break_search():
    def flaky(request: httpx.Request) -> httpx.Response:
        if request.url.host == "api.openalex.org":
            return httpx.Response(503)
        return handler(request)

    client = httpx.AsyncClient(transport=httpx.MockTransport(flaky))
    results, statuses = await aggregate.search_sources("bridge", client=client)
    by = {s.source: s for s in statuses}
    assert not by[Source.OPENALEX].ok and "OpenAlex" in by[Source.OPENALEX].error
    assert by[Source.ARXIV].ok
    assert results


async def test_filter_and_sort(mock_client):
    results, _ = await aggregate.search_sources("bridge sensors", client=mock_client)
    civil = aggregate.filter_and_sort(results, disciplines=[Discipline.CIVIL])
    assert civil and all(Discipline.CIVIL in r.paper.disciplines for r in civil)
    by_year = aggregate.filter_and_sort(results, sort=aggregate.SortBy.YEAR)
    years = [r.paper.year or 0 for r in by_year]
    assert years == sorted(years, reverse=True)
    by_cites = aggregate.filter_and_sort(results, sort=aggregate.SortBy.CITATIONS)
    # OpenAlex is preferred: the bridge paper sorts on 42 (OpenAlex), not 50.
    counts = [aggregate.citation_count(r) for r in by_cites]
    assert counts[0] == (120, Source.SEMANTIC_SCHOLAR)
    assert (42, Source.OPENALEX) in counts
    recent = aggregate.filter_and_sort(results, year_from=2021)
    assert all((r.paper.year or 0) >= 2021 for r in recent)
    oa = aggregate.filter_and_sort(results, open_access=True)
    assert all(r.paper.open_access for r in oa)


async def test_search_is_cached(mock_client):
    calls = {"n": 0}

    def counting(request):
        calls["n"] += 1
        return handler(request)

    client = httpx.AsyncClient(transport=httpx.MockTransport(counting))
    await aggregate.search_sources("bridge", client=client)
    first = calls["n"]
    await aggregate.search_sources("  Bridge ", client=client)
    assert calls["n"] == first


def test_search_endpoint(client, monkeypatch):
    monkeypatch.setattr(
        aggregate, "make_client", lambda: httpx.AsyncClient(transport=httpx.MockTransport(handler))
    )
    resp = client.get("/search", params={"q": "bridge sensors", "disciplines": "civil", "limit": 5})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["query"] == "bridge sensors"
    assert 0 < len(body["results"]) <= 5
    assert all("civil" in r["paper"]["disciplines"] for r in body["results"])
    assert {s["source"] for s in body["sources"]} == {"openalex", "semantic_scholar", "arxiv", "pubmed"}
    for r in body["results"]:
        for m in r["metrics"]:
            assert m["source"] and m["fetched_at"]


def test_search_endpoint_validates(client):
    assert client.get("/search", params={"q": "x"}).status_code == 422
    assert client.get("/search", params={"q": "bridge", "sort": "bogus"}).status_code == 422


def test_discipline_tagging():
    from app.sources.disciplines import tag

    assert tag("Seismic retrofit of reinforced concrete bridges", None) == [Discipline.CIVIL]
    assert Discipline.HEALTH_CARE in tag("Bone fracture", "patients with bone fracture")
    assert tag("A note on category theory", None) == [Discipline.OTHER]
    # "Structural health monitoring" is civil, not health care.
    assert Discipline.HEALTH_CARE not in tag(
        "Challenges in bridge health monitoring", "Structural health monitoring of bridges."
    )
    assert tag("Something unrelated", None, default=Discipline.HEALTH_CARE) == [Discipline.HEALTH_CARE]
