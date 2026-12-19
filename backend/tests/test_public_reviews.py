"""Published reviews by others (Crossref, Europe PMC), with HTTP mocked."""

import httpx
import pytest

from app.reviews import public
from app.schemas import Paper
from app.sources import lookup
from tests.test_papers import single

PAPER_DOI = "10.7554/elife.1"

CROSSREF_WORK = {
    "message": {
        "DOI": PAPER_DOI,
        "relation": {
            "has-review": [
                {"id-type": "doi", "id": "10.7554/eLife.1.sa1"},
                {"id-type": "doi", "id": "10.7554/eLife.1.sa2"},
                {"id-type": "doi", "id": "10.7554/eLife.1.sa0"},
            ]
        },
    }
}
CROSSREF_REVIEWS = {
    "message": {
        "items": [
            {
                "DOI": "10.7554/elife.1.sa1",
                "title": ["eLife Assessment: Bone sensors"],
                "author": [{"given": "Ana", "family": "Ruiz"}],
                "review": {"type": "editor-report", "stage": "pre-publication"},
                "published": {"date-parts": [[2026, 7, 10]]},
            },
            {
                "DOI": "10.7554/elife.1.sa2",
                "title": ["Reviewer #1 (Public review): Bone sensors"],
                "review": {"type": "referee-report", "stage": "pre-publication"},
                "published": {"date-parts": [[2026, 7, 10]]},
            },
            {
                "DOI": "10.7554/elife.1.sa0",
                "title": ["Author response: Bone sensors"],
                "author": [{"given": "Jane", "family": "Smith"}],
                "review": {"type": "author-comment"},
                "published": {"date-parts": [[2026, 7, 10]]},
            },
        ]
    }
}
EPMC_SEARCH = {"resultList": {"result": [{"id": "PPR1", "source": "PPR", "hasEvaluations": "Y"}]}}
EPMC_LINKS = {
    "dataLinkList": {
        "Category": [
            {
                "Name": "Sciety",
                "Section": [
                    {
                        "Tags": ["recommended_reviews"],
                        "Linklist": {
                            "Link": [
                                {
                                    "PublicationDate": "30-09-2026",
                                    "Target": {
                                        "Identifier": {"IDURL": "https://sciety.org/articles/activity/10.7554/elife.1"},
                                        "Title": "Read the evaluations of this preprint",
                                    },
                                }
                            ]
                        },
                    }
                ],
            }
        ]
    }
}


def handler(request: httpx.Request) -> httpx.Response:
    path = request.url.path
    if request.url.host == "api.crossref.org":
        if path == f"/works/{PAPER_DOI}":
            return httpx.Response(200, json=CROSSREF_WORK)
        if path == "/works":
            assert request.url.params["filter"].startswith("doi:10.7554/eLife.1.sa1,")
            return httpx.Response(200, json=CROSSREF_REVIEWS)
        return httpx.Response(404)
    if path.endswith("/search"):
        if PAPER_DOI in request.url.params["query"]:
            return httpx.Response(200, json=EPMC_SEARCH)
        return httpx.Response(200, json={"resultList": {"result": []}})
    if path.endswith("/datalinks"):
        return httpx.Response(200, json=EPMC_LINKS)
    return httpx.Response(404)


@pytest.fixture(autouse=True)
def _fast(monkeypatch):
    monkeypatch.setattr(public._crossref_limiter, "interval", 0)
    monkeypatch.setattr(public, "CROSSREF_RETRY_DELAY", 0)


def client(h=handler) -> httpx.AsyncClient:
    return httpx.AsyncClient(transport=httpx.MockTransport(h))


async def test_crossref_and_europe_pmc():
    r = await public.public_reviews(Paper(id=f"doi:{PAPER_DOI}", title="Bone sensors", doi=PAPER_DOI), client())
    assert r.sources_checked == ["crossref", "europe_pmc"]
    by_kind = {x.kind: x for x in r.reviews}
    assert by_kind["editor_report"].reviewers == ["Ana Ruiz"]
    assert by_kind["review"].url == "https://doi.org/10.7554/elife.1.sa2"
    assert by_kind["review"].stage == "pre-publication" and by_kind["review"].date == "2026-07-10"
    # The authors of a response are the paper's authors, not reviewers.
    assert by_kind["author_response"].reviewers == []
    ev = by_kind["evaluations"]
    assert ev.source == "europe_pmc" and ev.url.startswith("https://sciety.org/") and ev.date == "2026-09-30"
    assert "Sciety" in ev.title


async def test_no_reviews_and_no_ids():
    other = "10.1000/none"
    r = await public.public_reviews(Paper(id=f"doi:{other}", title="x", doi=other), client())
    assert r.reviews == [] and r.sources_checked == ["crossref", "europe_pmc"]
    r = await public.public_reviews(Paper(id="openalex:W1", title="x"), client())
    assert r.reviews == [] and r.sources_checked == []


async def test_crossref_retries_once_on_429():
    calls = {"n": 0}

    def flaky(request):
        if request.url.host == "api.crossref.org" and calls["n"] == 0:
            calls["n"] += 1
            return httpx.Response(429)
        return handler(request)

    r = await public.public_reviews(Paper(id=f"doi:{PAPER_DOI}", title="x", doi=PAPER_DOI), client(flaky))
    assert len([x for x in r.reviews if x.source == "crossref"]) == 3


async def test_failed_source_is_reported_and_not_cached():
    def down(request):
        if request.url.host == "api.crossref.org":
            return httpx.Response(503)
        return handler(request)

    paper = Paper(id=f"doi:{PAPER_DOI}", title="x", doi=PAPER_DOI)
    r = await public.public_reviews(paper, client(down))
    assert r.sources_checked == ["europe_pmc"] and [x.kind for x in r.reviews] == ["evaluations"]
    again = await public.public_reviews(paper, client())
    assert len(again.reviews) == 4  # the partial answer was not cached



def test_public_reviews_endpoint(monkeypatch):
    from fastapi.testclient import TestClient

    from app.main import create_app

    monkeypatch.setattr(lookup, "make_client", lambda: httpx.AsyncClient(transport=httpx.MockTransport(single)))
    monkeypatch.setattr(public, "make_client", lambda: client())
    api = TestClient(create_app())
    body = api.get("/papers/doi:10.1000/bridge.2020/public-reviews").json()
    assert body["paper_id"] == "doi:10.1000/bridge.2020" and body["reviews"] == []
    assert api.get("/papers/doi:10.9/none/public-reviews").status_code == 404
