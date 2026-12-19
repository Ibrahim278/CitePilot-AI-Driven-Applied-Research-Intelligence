"""Citation network (F20) from mocked OpenAlex reference lists."""

import httpx

from app.citations import network as network_mod

WORKS = [
    {"id": "https://openalex.org/W1", "doi": "https://doi.org/10.1/A", "ids": {},
     "referenced_works": ["https://openalex.org/W2", "https://openalex.org/W8", "https://openalex.org/W9"]},
    {"id": "https://openalex.org/W2", "doi": None, "ids": {"pmid": "https://pubmed.ncbi.nlm.nih.gov/55"},
     "referenced_works": ["https://openalex.org/W8", "https://openalex.org/W9"]},
    {"id": "https://openalex.org/W3", "doi": "https://doi.org/10.48550/arxiv.2101.00001", "ids": {},
     "referenced_works": ["https://openalex.org/W8", "https://openalex.org/W9", "https://openalex.org/W7"]},
]


def _install(monkeypatch, seen: list[str]):
    def handler(request: httpx.Request) -> httpx.Response:
        flt = request.url.params["filter"]
        seen.append(flt)
        field, values = flt.split(":", 1)
        wanted = set(values.split("|"))
        hits = []
        for w in WORKS:
            doi = (w["doi"] or "").removeprefix("https://doi.org/").lower()
            pmid = (w["ids"].get("pmid") or "").rsplit("/", 1)[-1]
            if (field == "doi" and doi in wanted) or (field == "pmid" and pmid in wanted):
                hits.append(w)
        return httpx.Response(200, json={"results": hits})

    monkeypatch.setattr(network_mod, "make_client", lambda: httpx.AsyncClient(transport=httpx.MockTransport(handler)))


async def test_network_links_citations_and_shared_references(monkeypatch):
    seen: list[str] = []
    _install(monkeypatch, seen)
    result = await network_mod.build_network(["doi:10.1/a", "pmid:55", "arxiv:2101.00001v2", "doi:10.9/unknown"])
    assert sorted(seen) == ["doi:10.48550/arxiv.2101.00001|10.1/a|10.9/unknown", "pmid:55"]
    links = {(l.source, l.target, l.kind, l.weight) for l in result.links}
    assert ("doi:10.1/a", "pmid:55", "cites", 1) in links
    # W1 and W2 share refs but already have a citation link, so no extra shared link.
    assert ("doi:10.1/a", "pmid:55", "shared_refs", 2) not in links
    assert ("arxiv:2101.00001v2", "doi:10.1/a", "shared_refs", 2) in links
    assert ("arxiv:2101.00001v2", "pmid:55", "shared_refs", 2) in links
    assert result.resolved == ["arxiv:2101.00001v2", "doi:10.1/a", "pmid:55"]
    assert result.source == "openalex"


def test_network_endpoint(client, monkeypatch):
    _install(monkeypatch, [])
    resp = client.post("/network", json={"paper_ids": ["doi:10.1/a", "pmid:55"]})
    assert resp.status_code == 200, resp.text
    assert resp.json()["links"][0]["kind"] == "cites"
    assert client.post("/network", json={"paper_ids": ["doi:10.1/a"]}).status_code == 422
