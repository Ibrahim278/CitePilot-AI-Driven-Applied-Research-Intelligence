"""Turn LLM failures into clear HTTP errors."""

from fastapi import HTTPException

from app.llm import LLMError, LLMNotConfiguredError


def llm_http_error(exc: LLMError) -> HTTPException:
    if isinstance(exc, LLMNotConfiguredError):
        return HTTPException(status_code=503, detail="AI features are off: ANTHROPIC_API_KEY is not set.")
    return HTTPException(status_code=502, detail=f"The AI request failed: {exc}")
