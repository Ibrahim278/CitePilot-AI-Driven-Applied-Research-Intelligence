"""Citation network (F20): which of the given papers cite each other, and which share
references, from OpenAlex reference lists. Nothing is inferred: every link is a
reference that OpenAlex records."""

import asyncio
from collections import Counter
from datetime import datetime, timezone
from itertools import combinations

import httpx

from app.core.config import get_settings
from app.db.store import ModelCache
from app.schemas.network import Network, NetworkLink
from app.sources.base import SourceError, make_client, normalize_doi

BASE_URL = "https://api.openalex.org"
BATCH = 50
MIN_SHARED = 2  # shared references needed for a "shared_refs" link
MAX_SHARED_LINKS = 80  # strongest only, so the map stays readable
_cache: ModelCache[Network] = ModelCache("network", Network, max_age=24 * 60 * 60)


def clear_cache() -> None:
    _cache.clear_memory()


def _filters(paper_ids: list[str]) -> list[tuple[str, dict[str, str]]]:
    """Group ids into OpenAlex filters. Returns (filter, {lookup key: paper id})."""
    groups: dict[str, dict[str, str]] = {"doi": {}, "pmid": {}, "ids.openalex": {}}
    for pid in paper_ids:
        kind, _, value = pid.partition(":")
        if kind == "doi":
            groups["doi"][f"doi:{value.lower()}"] = pid
        elif kind == "arxiv":
            groups["doi"][f"doi:10.48550/arxiv.{value.lower().split('v')[0]}"] = pid
        elif kind == "pmid":
            groups["pmid"][f"pmid:{value}"] = pid
        elif kind == "openalex":
            groups["ids.openalex"][f"openalex:{value.upper()}"] = pid
    out = []
    for field, keys in groups.items():
        items = list(keys.items())
        for i in range(0, len(items), BATCH):
            chunk = dict(items[i : i + BATCH])
            values = "|".join(k.split(":", 1)[1] for k in chunk)
            out.append((f"{field}:{values}", chunk))
    return out


async def _fetch(client: httpx.AsyncClient, flt: str) -> list[dict]:
    params = {"filter": flt, "select": "id,doi,ids,referenced_works", "per_page": "100"}
    if email := get_settings().openalex_email:
        params["mailto"] = email
    try:
        resp = await client.get(f"{BASE_URL}/works", params=params)
        resp.raise_for_status()
        return resp.json().get("results") or []
    except (httpx.HTTPError, ValueError) as exc:
        raise SourceError(f"OpenAlex: {exc}") from exc


def _keys(work: dict) -> list[str]:
    ids = work.get("ids") or {}
    keys = [f"openalex:{(work.get('id') or '').rsplit('/', 1)[-1].upper()}"]
    if doi := normalize_doi(work.get("doi")):
        keys.append(f"doi:{doi.lower()}")
    if pmid := ids.get("pmid"):
        keys.append(f"pmid:{pmid.rstrip('/').rsplit('/', 1)[-1]}")
    return keys


async def build_network(paper_ids: list[str]) -> Network:
    ids = sorted(set(paper_ids))
    key = "|".join(ids)
    if cached := _cache.get(key):
        return cached
    lookups = _filters(ids)
    async with make_client() as client:
        batches = await asyncio.gather(*(_fetch(client, flt) for flt, _ in lookups))

    known: dict[str, str] = {}  # lookup key -> paper id
    for _, chunk in lookups:
        known.update(chunk)
    refs: dict[str, set[str]] = {}  # paper id -> OpenAlex ids it references
    by_openalex: dict[str, str] = {}  # OpenAlex id -> paper id
    for work in (w for batch in batches for w in batch):
        pid = next((known[k] for k in _keys(work) if k in known), None)
        if pid is None or pid in refs:
            continue
        refs[pid] = {r.rsplit("/", 1)[-1].upper() for r in work.get("referenced_works") or []}
        by_openalex[_keys(work)[0].split(":", 1)[1]] = pid

    links: list[NetworkLink] = []
    for pid, cited in refs.items():
        for wid in cited:
            target = by_openalex.get(wid)
            if target and target != pid:
                links.append(NetworkLink(source=pid, target=target, kind="cites"))
    cites = {frozenset((link.source, link.target)) for link in links}
    shared = Counter()
    for a, b in combinations(sorted(refs), 2):
        n = len(refs[a] & refs[b])
        if n >= MIN_SHARED and frozenset((a, b)) not in cites:
            shared[(a, b)] = n
    links += [
        NetworkLink(source=a, target=b, kind="shared_refs", weight=n)
        for (a, b), n in shared.most_common(MAX_SHARED_LINKS)
    ]
    result = Network(links=links, resolved=sorted(refs), fetched_at=datetime.now(timezone.utc))
    _cache.set(key, result)
    return result
