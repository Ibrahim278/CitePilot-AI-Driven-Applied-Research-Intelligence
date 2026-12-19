# db

SQLite through the standard library `sqlite3` (`store.py`). The file comes from `DATABASE_URL` (default `sqlite:///./quillverge.sqlite3`, ignored by git).

| Table | Holds |
|---|---|
| `cache` | JSON by namespace and key: papers with their metrics (24 hours), query expansions, AI summaries, AI reviews and answers. Survives restarts. |
| `reviews` | Human reviews: paper id, 1 to 5 stars, text, optional name, time. |

`ModelCache` puts an in-memory layer in front of `cache` for one Pydantic model.
