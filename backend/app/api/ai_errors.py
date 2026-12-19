"""Turn LLM failures into clear, neutral HTTP errors.

The real reason (rate limit, billing, outage) goes to the server log; users
see a short message that is safe to show in a demo.
"""

import logging

from fastapi import HTTPException

from app.llm import LLMError, LLMNotConfiguredError

log = logging.getLogger(__name__)

UNAVAILABLE = "AI is unavailable right now. The papers and metrics below are not affected."


def llm_http_error(exc: LLMError) -> HTTPException:
    if isinstance(exc, LLMNotConfiguredError):
        return HTTPException(status_code=503, detail="AI features are switched off on this server.")
    log.warning("LLM request failed: %s", exc)
    return HTTPException(status_code=502, detail=UNAVAILABLE)
