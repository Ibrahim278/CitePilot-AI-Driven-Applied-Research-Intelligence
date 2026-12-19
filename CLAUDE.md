# CLAUDE.md

Guidance for Claude Code (and any other contributor) working in this repository.

## Project

**QuillVerge AI: Applied Research Intelligence** ("Where research fields converge") is a multi-page web app that helps students, PhD candidates, engineers, healthcare professionals and research scientists find, understand and judge research across Mechanical, Civil, Electrical and Health Care. It is being built for the **Pak Angels Hackathon** on a tight deadline.

Read these first:

- [PRD.md](PRD.md): requirements (F1 to F25), pages, data model, milestones. It is the source of truth for scope.
- [README.md](README.md): overview, tech stack, endpoints, setup.
- [SESSIONS.md](SESSIONS.md): what has been decided so far. **Add an entry at the end of every working session.**

## Architecture

- `frontend/`: React + Vite + TypeScript, React Router, Tailwind, TanStack Query, Recharts. It only talks to the backend API.
- `backend/app/`: FastAPI (Python 3.10+). One folder per component: `api`, `agent`, `llm`, `sources`, `retrieval`, `metrics`, `reviews`, `insights`, `analytics`, `citations`, `db`, `schemas`, `core`. Each folder's README says what belongs there.
- `eval/`: evaluation questions, scripts and results (PRD section 11).
- `docs/`: extra documentation.

## Commands

```bash
# Backend
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload      # http://localhost:8000/docs
pytest

# Frontend
cd frontend && npm install && npm run dev   # http://localhost:5173
npm test && npm run lint && npm run build   # vitest, oxlint, tsc + vite
```

Update these commands when they change. One `.env` at the repo root serves both apps.

## Rules

1. **No fabricated research.** Never invent papers, authors, DOIs, citation counts or quotes. Every answer must come from retrieved records, and every citation must resolve to a real DOI, arXiv ID or PubMed ID.
2. **Show where metrics come from.** Every metric records its source and fetch time, and the UI shows them. Do not silently mix citation counts from different sources.
3. **Label AI content.** Summaries and AI reviews are always marked as AI-generated and kept separate from human reviews.
4. **Use official APIs only.** Respect rate limits and terms, cache responses, and do not scrape.
5. **Keep the LLM swappable.** Call the LLM only through `backend/app/llm/`. Do not hard-code a provider elsewhere.
6. **Use one schema.** Every source connector returns the common `Paper` schema from `backend/app/schemas/`. Frontend types in `frontend/src/types/` mirror it.
7. **Keep secrets out of git.** Keys go in `.env` (see `.env.example`). Never commit `.env`.
8. **Work in scope order.** Must features and the MVP pages (Search, Results, Paper details) come before stretch pages. Check the PRD before adding scope.
9. **Write tests for new backend code** with pytest, and mock external APIs so tests run offline.

## Workflow

- Branch from `main` and open a pull request for every change. Keep PRs small and focused.
- Write commit messages in the imperative ("Add OpenAlex connector").
- Update the README, PRD and SESSIONS.md when a decision changes scope, stack or naming.

## Style

- Python: type hints, Pydantic models, `async` HTTP with `httpx`, small modules.
- TypeScript: strict mode, function components and hooks, one page component per file in `src/pages/`.
- Docs: plain, short sentences.
