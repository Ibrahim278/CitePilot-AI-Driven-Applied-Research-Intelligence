# Backend

FastAPI service in Python 3.10+. It does all the heavy lifting: searching sources, embeddings, the LLM agent, metrics, reviews and citations.

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt   # runtime deps plus pytest
uvicorn app.main:app --reload        # http://localhost:8000/docs
pytest
```

Settings come from the `.env` file at the repo root (`app/core/config.py`). `GET /health` reports the API version and whether the LLM key is set.

| Folder | Component |
|---|---|
| `app/api/` | FastAPI routers, one per area (search, papers, reviews, analytics, library, citations) |
| `app/agent/` | Query planner and ReAct-style reasoning loop |
| `app/llm/` | Thin, swappable LLM provider wrapper and prompts |
| `app/sources/` | One connector per data source, all returning the common `Paper` schema |
| `app/retrieval/` | Embeddings and the ChromaDB vector store |
| `app/metrics/` | Citation metrics: merge, normalise and cache |
| `app/reviews/` | Human reviews (users and peer reviews) and AI reviews |
| `app/insights/` | Cross-field insights and term translation |
| `app/analytics/` | Topic dashboard and citation network data |
| `app/citations/` | IEEE, APA, Vancouver and BibTeX formatting |
| `app/db/` | SQLite models (SQLAlchemy): library, notes, reviews, cache |
| `app/schemas/` | Pydantic models shared by the API |
| `app/core/` | Settings, environment variables and logging |
