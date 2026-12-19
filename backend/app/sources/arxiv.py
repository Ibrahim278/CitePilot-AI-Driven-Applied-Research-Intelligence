"""arXiv API connector (https://info.arxiv.org/help/api). Atom XML; at most one call every 3 seconds."""

import re
import xml.etree.ElementTree as ET

import httpx

from app.schemas import Author, Paper, Source
from app.sources import disciplines
from app.sources.base import RateLimiter, SearchHit, SourceError, clean_text, normalize_doi, paper_id

BASE_URL = "https://export.arxiv.org/api/query"
NS = {"a": "http://www.w3.org/2005/Atom", "arxiv": "http://arxiv.org/schemas/atom"}
_limiter = RateLimiter(3.0)
_VERSION = re.compile(r"v\d+$")


def arxiv_id_from_url(url: str) -> str:
    """'http://arxiv.org/abs/2101.00001v2' -> '2101.00001'."""
    return _VERSION.sub("", url.rstrip("/").split("/abs/", 1)[-1])


STOPWORDS = {"a", "an", "and", "the", "of", "for", "in", "on", "to", "with", "by", "how", "what", "can", "is", "are"}


def _query(text: str, joiner: str = "AND") -> str:
    words = [w for w in re.findall(r"[\w-]+", text) if w.lower() not in STOPWORDS]
    return f" {joiner} ".join(f"all:{w}" for w in words) if words else "all:*"


def parse_feed(xml_text: str) -> list[SearchHit]:
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        raise SourceError(f"arXiv: bad XML ({exc})") from exc
    hits: list[SearchHit] = []
    for entry in root.findall("a:entry", NS):
        raw_id = entry.findtext("a:id", default="", namespaces=NS)
        if "/abs/" not in raw_id:
            continue  # arXiv returns an error entry instead of a paper
        arxiv_id = arxiv_id_from_url(raw_id)
        title = clean_text(entry.findtext("a:title", namespaces=NS)) or "(untitled)"
        abstract = clean_text(entry.findtext("a:summary", namespaces=NS))
        published = entry.findtext("a:published", default="", namespaces=NS)
        doi = normalize_doi(entry.findtext("arxiv:doi", namespaces=NS))
        categories = [c.get("term", "") for c in entry.findall("a:category", NS)]
        labels = ["electrical and electronic engineering"] if any(c.startswith("eess") for c in categories) else []
        hits.append(
            SearchHit(
                paper=Paper(
                    id=paper_id(doi=doi, arxiv_id=arxiv_id, fallback=f"arxiv:{arxiv_id}"),
                    title=title,
                    authors=[
                        Author(
                            name=name,
                            affiliation=a.findtext("arxiv:affiliation", namespaces=NS),
                        )
                        for a in entry.findall("a:author", NS)
                        if (name := (a.findtext("a:name", namespaces=NS) or "").strip())
                    ],
                    year=int(published[:4]) if published[:4].isdigit() else None,
                    venue=clean_text(entry.findtext("arxiv:journal_ref", namespaces=NS)) or "arXiv",
                    abstract=abstract,
                    url=f"https://arxiv.org/abs/{arxiv_id}",
                    doi=doi,
                    arxiv_id=arxiv_id,
                    disciplines=disciplines.tag(title, abstract, labels),
                    open_access=True,
                    sources=[Source.ARXIV],
                )
            )
        )
    return hits


class ArxivConnector:
    source = Source.ARXIV

    async def search(self, client: httpx.AsyncClient, query: str, limit: int) -> list[SearchHit]:
        hits = await self._fetch(client, _query(query, "AND"), limit)
        if not hits and len(query.split()) > 1:
            # Requiring every word can find nothing; fall back to any word.
            hits = await self._fetch(client, _query(query, "OR"), limit)
        return hits

    async def get(self, client: httpx.AsyncClient, arxiv_id: str) -> SearchHit | None:
        hits = await self._fetch(client, None, 1, id_list=arxiv_id)
        return hits[0] if hits else None

    async def _fetch(
        self, client: httpx.AsyncClient, search_query: str | None, limit: int, id_list: str | None = None
    ) -> list[SearchHit]:
        params: dict[str, str | int] = {"start": 0, "max_results": min(limit, 100)}
        if search_query:
            params |= {"search_query": search_query, "sortBy": "relevance"}
        if id_list:
            params["id_list"] = id_list
        await _limiter.wait()
        try:
            resp = await client.get(BASE_URL, params=params)
            resp.raise_for_status()
        except httpx.HTTPError as exc:
            raise SourceError(f"arXiv: {exc}") from exc
        return parse_feed(resp.text)
