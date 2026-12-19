"""PubMed connector through NCBI E-utilities (https://www.ncbi.nlm.nih.gov/books/NBK25501/).

Two calls: `esearch` finds PMIDs, `efetch` returns the records as XML.
Without an API key NCBI allows 3 requests per second; with one, 10.
"""

import xml.etree.ElementTree as ET

import httpx

from app.core.config import get_settings
from app.schemas import Author, Discipline, Paper, Source
from app.sources import disciplines
from app.sources.base import RateLimiter, SearchHit, SourceError, clean_text, normalize_doi, paper_id

BASE_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
_limiter = RateLimiter(0.35)


def _text(el: ET.Element | None) -> str:
    return "".join(el.itertext()) if el is not None else ""


def _year(article: ET.Element) -> int | None:
    for path in (
        "MedlineCitation/Article/Journal/JournalIssue/PubDate/Year",
        "MedlineCitation/Article/ArticleDate/Year",
    ):
        value = article.findtext(path)
        if value and value.isdigit():
            return int(value)
    medline = article.findtext("MedlineCitation/Article/Journal/JournalIssue/PubDate/MedlineDate")
    if medline and medline[:4].isdigit():
        return int(medline[:4])
    return None


def parse_articles(xml_text: str) -> list[SearchHit]:
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        raise SourceError(f"PubMed: bad XML ({exc})") from exc
    hits: list[SearchHit] = []
    for article in root.findall("PubmedArticle"):
        pmid = article.findtext("MedlineCitation/PMID")
        art = article.find("MedlineCitation/Article")
        if not pmid or art is None:
            continue
        title = clean_text(_text(art.find("ArticleTitle"))) or "(untitled)"
        parts = []
        for block in art.findall("Abstract/AbstractText"):
            label = block.get("Label")
            body = _text(block).strip()
            parts.append(f"{label}: {body}" if label else body)
        abstract = clean_text(" ".join(parts))
        doi = None
        for aid in article.findall("PubmedData/ArticleIdList/ArticleId"):
            if aid.get("IdType") == "doi":
                doi = normalize_doi(aid.text)
        authors = []
        for a in art.findall("AuthorList/Author"):
            name = " ".join(p for p in (a.findtext("ForeName"), a.findtext("LastName")) if p)
            name = name or a.findtext("CollectiveName") or ""
            if name:
                authors.append(Author(name=name, affiliation=a.findtext("AffiliationInfo/Affiliation")))
        hits.append(
            SearchHit(
                paper=Paper(
                    id=paper_id(doi=doi, pubmed_id=pmid, fallback=f"pmid:{pmid}"),
                    title=title,
                    authors=authors,
                    year=_year(article),
                    venue=art.findtext("Journal/Title"),
                    abstract=abstract,
                    url=f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
                    doi=doi,
                    pubmed_id=pmid,
                    # PubMed also indexes engineering journals (e.g. Sensors), so use
                    # the text rules and fall back to Health Care only if nothing matches.
                    disciplines=disciplines.tag(title, abstract, default=Discipline.HEALTH_CARE),
                    sources=[Source.PUBMED],
                )
            )
        )
    return hits


class PubMedConnector:
    source = Source.PUBMED

    def _base_params(self) -> dict[str, str]:
        params = {"db": "pubmed", "tool": "quillverge"}
        key = get_settings().ncbi_api_key
        if key:
            params["api_key"] = key
        return params

    async def get(self, client: httpx.AsyncClient, pmid: str) -> SearchHit | None:
        await _limiter.wait()
        try:
            resp = await client.get(
                f"{BASE_URL}/efetch.fcgi",
                params={**self._base_params(), "id": pmid, "retmode": "xml"},
            )
            resp.raise_for_status()
        except httpx.HTTPError as exc:
            raise SourceError(f"PubMed: {exc}") from exc
        hits = parse_articles(resp.text)
        return hits[0] if hits else None

    async def search(self, client: httpx.AsyncClient, query: str, limit: int) -> list[SearchHit]:
        try:
            await _limiter.wait()
            resp = await client.get(
                f"{BASE_URL}/esearch.fcgi",
                params={**self._base_params(), "term": query, "retmax": min(limit, 100),
                        "retmode": "json", "sort": "relevance"},
            )
            resp.raise_for_status()
            ids = resp.json().get("esearchresult", {}).get("idlist", [])
            if not ids:
                return []
            await _limiter.wait()
            resp = await client.get(
                f"{BASE_URL}/efetch.fcgi",
                params={**self._base_params(), "id": ",".join(ids), "retmode": "xml"},
            )
            resp.raise_for_status()
        except (httpx.HTTPError, ValueError) as exc:
            raise SourceError(f"PubMed: {exc}") from exc
        hits = parse_articles(resp.text)
        order = {pmid: i for i, pmid in enumerate(ids)}  # keep PubMed's relevance order
        return sorted(hits, key=lambda h: order.get(h.paper.pubmed_id or "", len(order)))
