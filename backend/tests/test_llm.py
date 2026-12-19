from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.core.config import Settings
from app.llm import AnthropicLLM, LLMError, LLMNotConfiguredError, get_llm


def _fake_client(response):
    create = AsyncMock(return_value=response)
    client = SimpleNamespace(beta=SimpleNamespace(messages=SimpleNamespace(create=create)))
    return client, create


def _text(t):
    return SimpleNamespace(type="text", text=t)


async def test_complete_returns_text_and_sends_settings():
    client, create = _fake_client(
        SimpleNamespace(stop_reason="end_turn", content=[_text("Hello")])
    )
    llm = AnthropicLLM(Settings(anthropic_api_key="k"), client=client)
    assert await llm.complete("hi", system="be brief", effort="low") == "Hello"
    kwargs = create.call_args.kwargs
    assert kwargs["model"] == "claude-opus-5-5"
    assert kwargs["output_config"] == {"effort": "low"}
    assert kwargs["system"] == "be brief"
    assert kwargs["messages"] == [{"role": "user", "content": "hi"}]


async def test_refusal_raises():
    client, _ = _fake_client(SimpleNamespace(stop_reason="refusal", content=[]))
    llm = AnthropicLLM(Settings(anthropic_api_key="k"), client=client)
    with pytest.raises(LLMError):
        await llm.complete("hi")


def test_get_llm_without_key_raises():
    with pytest.raises(LLMNotConfiguredError):
        get_llm()


async def test_request_shape_through_real_sdk():
    """Run the real SDK against a mock transport, so no network is used."""
    import json

    import anthropic
    import httpx2

    seen: dict = {}

    def handler(request):
        seen["body"] = json.loads(request.content)
        seen["beta"] = request.headers.get("anthropic-beta")
        return httpx2.Response(
            200,
            json={
                "id": "msg_1",
                "type": "message",
                "role": "assistant",
                "model": "claude-opus-5-5",
                "content": [{"type": "text", "text": "ok"}],
                "stop_reason": "end_turn",
                "stop_sequence": None,
                "usage": {"input_tokens": 1, "output_tokens": 1},
            },
        )

    sdk = anthropic.AsyncAnthropic(
        api_key="test",
        http_client=anthropic.DefaultAsyncHttpxClient(
            transport=httpx2.MockTransport(handler)
        ),
    )
    llm = AnthropicLLM(Settings(anthropic_api_key="test"), client=sdk)
    assert await llm.complete("hi") == "ok"
    assert seen["body"]["model"] == "claude-opus-5-5"
    assert seen["body"]["output_config"] == {"effort": "medium"}
    assert seen["body"]["fallbacks"] == "default"
    assert seen["beta"] == "server-side-fallback-2026-07-01"


async def test_api_errors_become_llm_errors():
    import anthropic
    import httpx2

    request = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
    response = httpx2.Response(
        400,
        request=request,
        json={"error": {"type": "invalid_request_error", "message": "Your credit balance is too low"}},
    )
    error = anthropic.BadRequestError("bad", response=response, body=response.json())
    client = SimpleNamespace(beta=SimpleNamespace(messages=SimpleNamespace(create=AsyncMock(side_effect=error))))
    llm = AnthropicLLM(Settings(anthropic_api_key="k"), client=client)
    with pytest.raises(LLMError, match="400: Your credit balance is too low"):
        await llm.complete("hi")

    client.beta.messages.create = AsyncMock(side_effect=anthropic.APIConnectionError(request=request))
    with pytest.raises(LLMError, match="Connection error"):
        await llm.complete("hi")
