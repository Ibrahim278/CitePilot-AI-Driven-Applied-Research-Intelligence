"""Research assistant chat (F10): multi-turn, answered only from the given papers."""

from datetime import datetime, timezone

from app.agent.answer import clean_citations, format_papers
from app.core.config import get_settings
from app.llm import LLMError, get_llm, prompts
from app.schemas import ChatMessage, ChatReply, Citation, Paper

NOT_COVERED = "NOT_COVERED"
NOTHING_FOUND = "These papers do not answer that. Try asking about their methods, results or limitations."
MAX_HISTORY_CHARS = 6000


def format_history(messages: list[ChatMessage]) -> str:
    lines: list[str] = []
    total = 0
    for m in reversed(messages):  # keep the newest turns when the chat gets long
        line = f"{'User' if m.role == 'user' else 'Assistant'}: {m.content.strip()}"
        total += len(line)
        if total > MAX_HISTORY_CHARS and lines:
            break
        lines.append(line)
    return "\n\n".join(reversed(lines))


async def chat(papers: list[Paper], messages: list[ChatMessage]) -> ChatReply:
    if messages[-1].role != "user":
        raise ValueError("The last message must be the user's.")
    reply = await get_llm().complete(
        prompts.CHAT_PROMPT.format(papers=format_papers(papers, max_chars=2000), history=format_history(messages)),
        system=prompts.CHAT_SYSTEM,
        effort="medium",
    )
    reply = reply.strip()
    covered = not reply.startswith(NOT_COVERED)
    reply = reply.removeprefix(NOT_COVERED).strip()
    text, cited = clean_citations(reply, len(papers))
    if not cited:
        if covered:
            raise LLMError("The reply cited none of the papers, so it is not shown.")
        text, covered = NOTHING_FOUND, False
    return ChatReply(
        text=text,
        covered=covered,
        citations=[
            Citation(number=n, paper_id=papers[n - 1].id, title=papers[n - 1].title, year=papers[n - 1].year)
            for n in cited
        ],
        model=get_settings().llm_model,
        generated_at=datetime.now(timezone.utc),
    )
