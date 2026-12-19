"""Research assistant chat (F10), with a fake LLM."""

import pytest

from app.agent import chat as chat_mod
from app.llm import LLMError
from app.schemas import ChatMessage
from tests.test_ai import FakeLLM, _mock_sources, paper


@pytest.fixture
def llm(monkeypatch):
    from app.core.config import get_settings

    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key")
    get_settings.cache_clear()

    def install(*replies: str) -> FakeLLM:
        fake = FakeLLM(*replies)
        monkeypatch.setattr(chat_mod, "get_llm", lambda: fake)
        return fake

    return install


def msgs(*texts: str) -> list[ChatMessage]:
    return [ChatMessage(role="user" if i % 2 == 0 else "assistant", content=t) for i, t in enumerate(texts)]


async def test_follow_up_uses_history_and_keeps_real_citations(llm):
    fake = llm("The second one is cheaper [2][5].")
    reply = await chat_mod.chat([paper(1), paper(2)], msgs("Which sensors?", "Accelerometers [1].", "Which is cheaper?"))
    assert reply.text == "The second one is cheaper [2]." and reply.covered
    assert [c.paper_id for c in reply.citations] == ["doi:10.1/2"]
    prompt = fake.calls[0]["prompt"]
    assert "User: Which sensors?" in prompt and "Assistant: Accelerometers [1]." in prompt
    assert prompt.rstrip().endswith("Reply to the user's last message.")


async def test_not_covered_replies(llm):
    llm("NOT_COVERED\nThey only cover tibia healing [1].")
    reply = await chat_mod.chat([paper(1)], msgs("What about bridges?"))
    assert not reply.covered and reply.text == "They only cover tibia healing [1]."
    llm("NOT_COVERED\nNothing relevant.")
    reply = await chat_mod.chat([paper(1)], msgs("Stock tips?"))
    assert reply.text == chat_mod.NOTHING_FOUND and reply.citations == []


async def test_uncited_answer_is_rejected(llm):
    llm("Bridges are great.")
    with pytest.raises(LLMError):
        await chat_mod.chat([paper(1)], msgs("Tell me"))


def test_history_keeps_newest_turns():
    long = "x" * 3500
    text = chat_mod.format_history(msgs("old " + long, "a", "new " + long))
    assert "new" in text and "old" not in text


def test_chat_endpoint(client, monkeypatch, llm):
    _mock_sources(monkeypatch)
    results = client.get("/search", params={"q": "bridge", "expand": "false"}).json()["results"]
    ids = [r["paper"]["id"] for r in results][:2]
    llm("Fibre optics [1].")
    resp = client.post("/chat", json={"paper_ids": ids, "messages": [{"role": "user", "content": "How?"}]})
    assert resp.status_code == 200, resp.text
    assert resp.json()["citations"][0]["paper_id"] == ids[0]
    bad = client.post("/chat", json={"paper_ids": ids, "messages": [{"role": "assistant", "content": "Hi"}]})
    assert bad.status_code == 422
