# agent

The LLM-driven steps. Every call goes through `app/llm/` (prompts in `app/llm/prompts.py`), and every output is marked `ai_generated`.

| File | What it does |
|---|---|
| `expand.py` | Turns a question into search terms per field plus 2 or 3 extra queries (F3). The extra queries run on OpenAlex. Returns nothing (and search still works) if the key is missing or the call fails. |
| `summarize.py` | Objective, method, results and limitations from the abstract only (F5). Refuses papers without an abstract. |
| `answer.py` | Cited answer from numbered papers (F6). Removes any [n] that is not one of the given papers, and rejects an answer that cites none. |
| `json_reply.py` | Reads a JSON object out of a model reply. |

All three cache results in memory for now; the SQLite cache comes with the metrics block.
