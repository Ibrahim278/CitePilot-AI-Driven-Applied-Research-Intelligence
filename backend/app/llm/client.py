"""The only place that talks to an LLM provider (CLAUDE.md rule 5).

Callers depend on the `LLMClient` protocol and get an instance from
`get_llm()`. To swap providers, add another implementation here and
return it from `get_llm()`.
"""

from functools import lru_cache
from typing import Protocol

import anthropic

from app.core.config import Settings, get_settings


class LLMError(RuntimeError):
    """The LLM call failed or returned no usable text."""


class LLMNotConfiguredError(LLMError):
    """No API key is set."""


def _api_error_message(exc: anthropic.APIError) -> str:
    status = getattr(exc, "status_code", None)
    body = exc.body if isinstance(exc.body, dict) else {}
    detail = (body.get("error") or {}).get("message") if isinstance(body.get("error"), dict) else None
    text = detail or exc.message or exc.__class__.__name__
    return f"Claude API error{f' {status}' if status else ''}: {text}"


class LLMClient(Protocol):
    async def complete(
        self, prompt: str, *, system: str | None = None, effort: str | None = None
    ) -> str: ...


class AnthropicLLM:
    """Claude through the official `anthropic` SDK."""

    def __init__(
        self, settings: Settings, client: anthropic.AsyncAnthropic | None = None
    ) -> None:
        self._settings = settings
        self._client = client or anthropic.AsyncAnthropic(
            api_key=settings.anthropic_api_key
        )

    async def complete(
        self, prompt: str, *, system: str | None = None, effort: str | None = None
    ) -> str:
        kwargs: dict = {}
        if system:
            kwargs["system"] = system
        try:
            response = await self._client.beta.messages.create(
                model=self._settings.llm_model,
                max_tokens=self._settings.llm_max_tokens,
                output_config={"effort": effort or self._settings.llm_effort},
                # On a safety decline, the API re-runs the request on a fallback model.
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
                messages=[{"role": "user", "content": prompt}],
                **kwargs,
            )
        except anthropic.APIError as exc:
            # Rate limits, outages, billing and auth errors: callers handle LLMError
            # and carry on without AI (search still works).
            raise LLMError(_api_error_message(exc)) from exc
        if response.stop_reason == "refusal":
            raise LLMError("The model declined this request.")
        text = "".join(b.text for b in response.content if b.type == "text")
        if not text:
            raise LLMError("The model returned no text.")
        return text


@lru_cache
def get_llm() -> LLMClient:
    settings = get_settings()
    if not settings.llm_configured:
        raise LLMNotConfiguredError("Set ANTHROPIC_API_KEY in .env to use the LLM.")
    return AnthropicLLM(settings)
