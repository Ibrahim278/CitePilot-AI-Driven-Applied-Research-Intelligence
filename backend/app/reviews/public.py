"""Reviews by others that are already published (F18).

- Crossref: journals that publish their peer review (eLife, F1000, PeerJ, SAGE,
  Copernicus, ...) register each review with a `has-review` link from the paper.
- Europe PMC: for preprints, a link to public evaluations collected by Sciety.

Only real, linked records are returned; most papers have none. OpenReview is
left out because its API asks guests to pass a browser challenge.
"""

import asyncio
import logging
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import get_settings
from app.db.store import ModelCache
from app.schemas import Paper, PublicReview, PublicReviews
from app.sources.base import RateLimiter, make_client

log = logging.getLogger(__name__)

CROSSREF = "https://api.crossref.org"
EUROPE_PMC = "https://www.ebi.ac.uk/europepmc/webservices/rest"
MAX_REVIEWS = 30
_crossref_limiter = RateLimiter(0.2)
_cache: ModelCache[PublicReviews] = ModelCache("public_reviews", PublicReviews, max_age=24 * 60 * 60)

_KINDS = {
    "referee-report": "review",
    "editor-report": "editor_report",
    "decision-letter": "decision",
    "author-comment": "author_response",
    "aggregate": "editor_report",
}


def _crossref_params() -> dict[str, str]:
    email = get_settings().openalex_email  # the same contact address joins Crossref's polite pool
    return {"mailto": email} if email else {}


def _kind(item: dict[str, Any]) -> str:
    title = " ".join(item.get("title") or []).lower()
    if title.startswith("decision"):
        return "decision"
    if title.startswith("author response"):
        return "author_response"
    return _KINDS.get((item.get("review") or {}).get("type"), "review")


def _date(item: dict[str, Any]) -> str | None:
    for key in ("published", "created"):
        parts = ((item.get(key) or {}).get("date-parts") or [[None]])[0]
        if parts and parts[0]:
            return "-".join(f"{p:02d}" if i else str(p) for i, p in enumerate(parts))
    return None


def parse_crossref_review(item: dict[str, Any]) -> PublicReview:
    doi = item["DOI"]
    kind = _kind(item)
    reviewers = []
    if kind != "author_response":  # the authors of a response are the paper's authors
        reviewers = [
            " ".join(p for p in (a.get("given"), a.get("family")) if p) or a.get("name", "")
            for a in item.get("author") or []
        ]
    return PublicReview(
        source="crossref",
        kind=kind,
        title=" ".join(item.get("title") or []) or "Peer review",
        reviewers=[r for r in reviewers if r],
        date=_date(item),
        url=f"https://doi.org/{doi}",
        doi=doi,
        stage=(item.get("review") or {}).get("stage"),
    )


CROSSREF_RETRY_DELAY = 1.0


async def _crossref_get(client: httpx.AsyncClient, url: str, params: dict) -> httpx.Response:
    """GET with one polite retry on HTTP 429 (Crossref's public pool is shared)."""
    for attempt in range(2):
        await _crossref_limiter.wait()
        resp = await client.get(url, params=params)
        if resp.status_code != 429 or attempt == 1:
            return resp
        await asyncio.sleep(CROSSREF_RETRY_DELAY)
    return resp


async def crossref_reviews(client: httpx.AsyncClient, doi: str) -> list[PublicReview]:
    resp = await _crossref_get(client, f"{CROSSREF}/works/{doi}", _crossref_params())
    if resp.status_code == 404:
        return []
    resp.raise_for_status()
    links = (resp.json().get("message", {}).get("relation") or {}).get("has-review") or []
    review_dois = [link["id"] for link in links if link.get("id-type") == "doi"][:MAX_REVIEWS]
    if not review_dois:
        return []
    resp = await _crossref_get(
        client,
        f"{CROSSREF}/works",
        {**_crossref_params(), "filter": ",".join(f"doi:{d}" for d in review_dois), "rows": MAX_REVIEWS},
    )
    resp.raise_for_status()
    reviews = [parse_crossref_review(i) for i in resp.json().get("message", {}).get("items") or []]
    order = {"editor_report": 0, "review": 1, "decision": 2, "author_response": 3}
    return sorted(reviews, key=lambda r: (r.date or "", -order.get(r.kind, 9), r.title), reverse=True)


async def europe_pmc_evaluations(client: httpx.AsyncClient, paper: Paper) -> list[PublicReview]:
    if paper.doi:
        query = f'DOI:"{paper.doi}"'
    elif paper.pubmed_id:
        query = f"EXT_ID:{paper.pubmed_id} AND SRC:MED"
    else:
        return []
    resp = await client.get(f"{EUROPE_PMC}/search", params={"query": query, "format": "json", "resultType": "core"})
    resp.raise_for_status()
    results = resp.json().get("resultList", {}).get("result") or []
    if not results or results[0].get("hasEvaluations") != "Y":
        return []
    record = results[0]
    resp = await client.get(f"{EUROPE_PMC}/{record['source']}/{record['id']}/datalinks", params={"format": "json"})
    resp.raise_for_status()
    out = []
    for category in resp.json().get("dataLinkList", {}).get("Category") or []:
        for section in category.get("Section") or []:
            if "recommended_reviews" not in (section.get("Tags") or []):
                continue
            for link in (section.get("Linklist") or {}).get("Link") or []:
                target = link.get("Target") or {}
                url = (target.get("Identifier") or {}).get("IDURL")
                if not url:
                    continue
                day, _, rest = (link.get("PublicationDate") or "").partition("-")
                month, _, year = rest.partition("-")
                out.append(
                    PublicReview(
                        source="europe_pmc",
                        kind="evaluations",
                        title=f"{target.get('Title') or 'Public evaluations'} ({category.get('Name', 'Europe PMC')})",
                        date=f"{year}-{month}-{day}" if year else None,
                        url=url,
                    )
                )
    return out


async def public_reviews(paper: Paper, client: httpx.AsyncClient | None = None) -> PublicReviews:
    if cached := _cache.get(paper.id):
        return cached
    own = client is None
    client = client or make_client()
    checked: list[str] = []
    calls = []
    if paper.doi:
        checked.append("crossref")
        calls.append(crossref_reviews(client, paper.doi))
    if paper.doi or paper.pubmed_id:
        checked.append("europe_pmc")
        calls.append(europe_pmc_evaluations(client, paper))
    try:
        outcomes = await asyncio.gather(*calls, return_exceptions=True)
    finally:
        if own:
            await client.aclose()
    reviews: list[PublicReview] = []
    failed = False
    for source, outcome in zip(checked, outcomes):
        if isinstance(outcome, BaseException):
            log.warning("Public reviews from %s failed: %s", source, outcome)
            failed = True
        else:
            reviews.extend(outcome)
    result = PublicReviews(
        paper_id=paper.id,
        reviews=reviews,
        sources_checked=[s for s, o in zip(checked, outcomes) if not isinstance(o, BaseException)],
        fetched_at=datetime.now(timezone.utc),
    )
    if not failed:  # do not cache a partial answer
        _cache.set(paper.id, result)
    return result


def clear_cache() -> None:
    _cache.clear_memory()
