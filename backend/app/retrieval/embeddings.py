"""Local text embeddings (all-MiniLM-L6-v2 through fastembed, which runs ONNX).

No API key and no torch. The model (about 90 MB) downloads from Hugging Face
on first use. Vectors are cached per paper id in memory.
"""

import logging
from functools import lru_cache
from typing import Protocol

import numpy as np

from app.core.config import get_settings

log = logging.getLogger(__name__)


class Embedder(Protocol):
    def embed(self, texts: list[str]) -> np.ndarray:
        """Return one L2-normalised row per text."""
        ...


class FastEmbedEmbedder:
    def __init__(self, model_name: str) -> None:
        from fastembed import TextEmbedding  # imported lazily: loading takes a few seconds

        # One thread and small batches keep memory low enough for Render's 512 MB free tier.
        self._model = TextEmbedding(model_name, threads=1)

    def embed(self, texts: list[str]) -> np.ndarray:
        vectors = np.array(list(self._model.embed(texts, batch_size=16)), dtype=np.float32)
        norms = np.linalg.norm(vectors, axis=1, keepdims=True)
        return vectors / np.where(norms == 0, 1, norms)


@lru_cache
def get_embedder() -> Embedder | None:
    """The embedder, or None if semantic rerank is off or the model cannot load."""
    settings = get_settings()
    if not settings.semantic_rerank:
        return None
    try:
        return FastEmbedEmbedder(settings.embedding_model)
    except Exception as exc:  # missing package, no network for the first download, ...
        log.warning("Semantic rerank disabled: %s", exc)
        return None
