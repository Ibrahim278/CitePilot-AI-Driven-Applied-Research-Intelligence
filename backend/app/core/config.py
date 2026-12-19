"""Application settings, loaded from environment variables and `.env`."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# The repo root holds the single `.env` file shared by backend and frontend.
REPO_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(REPO_ROOT / ".env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "QuillVerge AI"
    environment: str = "development"

    # Comma-separated list of frontend origins allowed to call the API.
    cors_origins: str = "http://localhost:5173"
    # Optional regex for more origins, e.g. Vercel previews: https://quillverge-.*\.vercel\.app
    cors_origin_regex: str | None = None

    # LLM (Claude through the official anthropic SDK; see app/llm/).
    anthropic_api_key: str | None = None
    llm_model: str = "claude-opus-5-5"
    llm_effort: str = "medium"
    llm_max_tokens: int = 16000

    # Embeddings (local all-MiniLM-L6-v2 through fastembed/ONNX; see app/retrieval/).
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    semantic_rerank: bool = True
    # LLM query expansion into discipline-specific terms (needs ANTHROPIC_API_KEY).
    query_expansion: bool = True

    # Data sources.
    semantic_scholar_api_key: str | None = None
    openalex_email: str | None = None
    ncbi_api_key: str | None = None
    ieee_xplore_api_key: str | None = None

    # Local storage.
    database_url: str = "sqlite:///./quillverge.sqlite3"

    @property
    def cors_origin_list(self) -> list[str]:
        # Browsers send origins without a trailing slash, so drop any that were typed.
        return [o.strip().rstrip("/") for o in self.cors_origins.split(",") if o.strip()]

    @property
    def llm_configured(self) -> bool:
        return bool(self.anthropic_api_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
