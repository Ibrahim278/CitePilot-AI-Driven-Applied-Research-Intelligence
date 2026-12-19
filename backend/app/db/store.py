"""SQLite storage: a cache for metrics and AI output, and human reviews.

Plain `sqlite3` from the standard library. Calls are tiny, so they run inline
behind one lock. The file comes from `DATABASE_URL` (`sqlite:///path`).
"""

import json
import sqlite3
import threading
import time
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Generic, TypeVar

from pydantic import BaseModel

from app.core.config import get_settings

SCHEMA = """
CREATE TABLE IF NOT EXISTS cache (
    namespace TEXT NOT NULL,
    key TEXT NOT NULL,
    value TEXT NOT NULL,
    stored_at REAL NOT NULL,
    PRIMARY KEY (namespace, key)
);
CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    paper_id TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    text TEXT NOT NULL,
    reviewer TEXT,
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reviews_paper ON reviews (paper_id);
"""


def db_path(url: str) -> str:
    if url.startswith("sqlite:///"):
        return url.removeprefix("sqlite:///") or ":memory:"
    if url.startswith("sqlite://"):
        return ":memory:"
    raise ValueError(f"Only sqlite:/// URLs are supported, got {url!r}")


class Store:
    def __init__(self, path: str) -> None:
        if path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(path, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._lock = threading.Lock()
        with self._lock:
            self._conn.executescript(SCHEMA)

    # ------------------------------------------------------------- cache

    def cache_get(self, namespace: str, key: str, max_age: float | None = None) -> str | None:
        with self._lock:
            row = self._conn.execute(
                "SELECT value, stored_at FROM cache WHERE namespace = ? AND key = ?", (namespace, key)
            ).fetchone()
        if row is None or (max_age is not None and time.time() - row["stored_at"] > max_age):
            return None
        return row["value"]

    def cache_set(self, namespace: str, key: str, value: str) -> None:
        with self._lock, self._conn:
            self._conn.execute(
                "INSERT OR REPLACE INTO cache (namespace, key, value, stored_at) VALUES (?, ?, ?, ?)",
                (namespace, key, value, time.time()),
            )

    # ----------------------------------------------------------- reviews

    def add_review(self, paper_id: str, rating: int, text: str, reviewer: str | None) -> dict:
        created = datetime.now(timezone.utc).isoformat()
        with self._lock, self._conn:
            cur = self._conn.execute(
                "INSERT INTO reviews (paper_id, rating, text, reviewer, created_at) VALUES (?, ?, ?, ?, ?)",
                (paper_id, rating, text, reviewer, created),
            )
        return {"id": cur.lastrowid, "paper_id": paper_id, "rating": rating, "text": text,
                "reviewer": reviewer, "created_at": created}

    def reviews(self, paper_id: str) -> list[dict]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM reviews WHERE paper_id = ? ORDER BY created_at DESC, id DESC", (paper_id,)
            ).fetchall()
        return [dict(r) for r in rows]

    def rating_summaries(self, paper_ids: list[str]) -> dict[str, tuple[float, int]]:
        if not paper_ids:
            return {}
        marks = ",".join("?" * len(paper_ids))
        with self._lock:
            rows = self._conn.execute(
                f"SELECT paper_id, AVG(rating) AS avg, COUNT(*) AS n FROM reviews "
                f"WHERE paper_id IN ({marks}) GROUP BY paper_id",
                paper_ids,
            ).fetchall()
        return {r["paper_id"]: (round(r["avg"], 2), r["n"]) for r in rows}


@lru_cache
def get_store() -> Store:
    return Store(db_path(get_settings().database_url))


M = TypeVar("M", bound=BaseModel)


class ModelCache(Generic[M]):
    """Memory in front of SQLite for one kind of Pydantic model."""

    def __init__(self, namespace: str, model: type[M], max_age: float | None = None) -> None:
        self.namespace = namespace
        self.model = model
        self.max_age = max_age
        self._memory: dict[str, tuple[float, M]] = {}

    def get(self, key: str) -> M | None:
        hit = self._memory.get(key)
        if hit and (self.max_age is None or time.time() - hit[0] <= self.max_age):
            return hit[1]
        raw = get_store().cache_get(self.namespace, key, self.max_age)
        if raw is None:
            return None
        value = self.model.model_validate(json.loads(raw))
        self._memory[key] = (time.time(), value)
        return value

    def set(self, key: str, value: M) -> None:
        self._memory[key] = (time.time(), value)
        get_store().cache_set(self.namespace, key, value.model_dump_json())

    def clear_memory(self) -> None:
        self._memory.clear()
