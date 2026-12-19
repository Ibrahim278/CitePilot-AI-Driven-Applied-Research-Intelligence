"""Shared pieces for source connectors."""

import asyncio
import re
import time
from dataclasses import dataclass
from typing import Protocol

import httpx

from app import __version__
from app.schemas import Paper, PaperMetrics, Source

USER_AGENT = f"QuillVerge/{__version__} (research assistant; official APIs only)"
DEFAULT_TIMEOUT = httpx.Timeout(20.0, connect=10.0)


@dataclass
class SearchHit:
    """A paper from one source, plus that source's metrics if it has any."""

    paper: Paper
    metrics: PaperMetrics | None = None


class SourceConnector(Protocol):
    source: Source

    async def search(self, client: httpx.AsyncClient, query: str, limit: int) -> list[SearchHit]: ...


class SourceError(Exception):
    """A source failed or returned something we could not read."""


def make_client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        timeout=DEFAULT_TIMEOUT,
        headers={"User-Agent": USER_AGENT},
        follow_redirects=True,
    )


class RateLimiter:
    """Allow at most one call per `interval` seconds (per process)."""

    def __init__(self, interval: float) -> None:
        self.interval = interval
        self._lock = asyncio.Lock()
        self._last = 0.0

    async def wait(self) -> None:
        async with self._lock:
            delay = self._last + self.interval - time.monotonic()
            if delay > 0:
                await asyncio.sleep(delay)
            self._last = time.monotonic()


_DOI_PREFIX = re.compile(r"^(https?://(dx\.)?doi\.org/|doi:)", re.IGNORECASE)


def normalize_doi(doi: str | None) -> str | None:
    if not doi:
        return None
    doi = _DOI_PREFIX.sub("", doi.strip()).strip()
    return doi.lower() or None


def normalize_title(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", title.lower()).strip()


def clean_text(text: str | None) -> str | None:
    if not text:
        return None
    text = re.sub(r"<[^>]+>", "", text)  # strip JATS/HTML tags in abstracts
    text = re.sub(r"\s+", " ", text).strip()
    return text or None


def paper_id(
    *,
    doi: str | None = None,
    arxiv_id: str | None = None,
    pubmed_id: str | None = None,
    fallback: str,
) -> str:
    """Stable QuillVerge id: prefer DOI, then arXiv, then PubMed, then the source id."""
    if doi:
        return f"doi:{doi}"
    if arxiv_id:
        return f"arxiv:{arxiv_id}"
    if pubmed_id:
        return f"pmid:{pubmed_id}"
    return fallback
