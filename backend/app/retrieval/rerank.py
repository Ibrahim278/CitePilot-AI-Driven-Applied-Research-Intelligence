"""Rerank search results by meaning, not just shared words (F3).

The score mixes cosine similarity between the question and each paper's
title and abstract with the source-rank fusion score from the aggregator.
"""

import asyncio

import numpy as np

from app.retrieval.embeddings import Embedder, get_embedder
from app.schemas import SearchResult

SEMANTIC_WEIGHT = 0.7
_vectors: dict[str, np.ndarray] = {}
MAX_CACHED = 10000  # about 15 MB of vectors


def paper_text(r: SearchResult) -> str:
    return f"{r.paper.title}. {r.paper.abstract or ''}"[:2000]


def _normalise(values: np.ndarray) -> np.ndarray:
    lo, hi = float(values.min()), float(values.max())
    return np.zeros_like(values) if hi - lo < 1e-9 else (values - lo) / (hi - lo)


def rerank_sync(query: str, results: list[SearchResult], embedder: Embedder) -> list[SearchResult]:
    if not results:
        return results
    missing = [r for r in results if r.paper.id not in _vectors]
    if missing:
        for r, v in zip(missing, embedder.embed([paper_text(r) for r in missing])):
            _vectors[r.paper.id] = v
        while len(_vectors) > MAX_CACHED:
            _vectors.pop(next(iter(_vectors)))
    q = embedder.embed([query])[0]
    sims = np.array([float(_vectors[r.paper.id] @ q) for r in results])
    fused = np.array([r.score for r in results])
    scores = SEMANTIC_WEIGHT * _normalise(sims) + (1 - SEMANTIC_WEIGHT) * _normalise(fused)
    out = [
        r.model_copy(update={"score": round(float(s), 6), "similarity": round(float(sim), 4)})
        for r, s, sim in zip(results, scores, sims)
    ]
    out.sort(key=lambda r: r.score, reverse=True)
    return out


async def rerank(query: str, results: list[SearchResult]) -> tuple[list[SearchResult], bool]:
    """Returns the reranked results and whether reranking ran."""
    embedder = await asyncio.to_thread(get_embedder)
    if embedder is None:
        return results, False
    return await asyncio.to_thread(rerank_sync, query, results, embedder), True


def clear_cache() -> None:
    _vectors.clear()
