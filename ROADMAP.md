# Roadmap to submission

**Deadline:** Sunday 20 December 2026, 11:59 PM PKT (1:59 PM Toronto, 18:59 UTC).
**Target:** submit by **1:15 PM Toronto Sunday** (11:15 PM PKT), leaving 45 minutes of buffer.
**Time left when this plan was written:** about 39 hours (from Friday 10:30 PM Toronto).

Times below are Toronto time (where Ibrahim works), with PKT alongside. Milestone IDs (M0 to M8) and feature IDs (F1 to F25) refer to [PRD.md](PRD.md).

## Guiding rules

1. **Always have something to submit.** By 11:00 PM Saturday (Toronto) the core flow (search, results, paper details) must work end to end and be deployed. Everything after that is extra.
2. **Build the Must features first** (PRD section 6). Cut "Could" features before "Should" features.
3. **One small PR per block**, merged before the next block starts, so `main` always runs.
4. **Feature freeze at 9:30 AM Sunday (Toronto).** After that, only bug fixes, evaluation, deployment and the demo.
5. **Free data sources only for the MVP:** arXiv, Semantic Scholar, PubMed and OpenAlex. IEEE Xplore and OpenReview are stretch goals.

## Decisions (all confirmed by Ibrahim, 19 Dec)

| Decision | Choice | Why |
|---|---|---|
| LLM provider | **Decided: Claude.** Claude Opus 5.5 (`claude-opus-5-5`) through the official `anthropic` Python SDK, called only from `backend/app/llm/`. Key in `ANTHROPIC_API_KEY`. | Ibrahim chose Claude (19 Dec). Opus 5.5 is the current default model ($4 in / $20 out per million tokens). Anthropic has no embeddings API, so embeddings stay local (next row). |
| Embeddings | **Decided:** `all-MiniLM-L6-v2`, run locally. Runs through `fastembed` (ONNX) instead of `sentence-transformers` since 19 Dec: same model, about 200 MB installed instead of several GB with torch, so it fits Render's free tier. | No API key, small download, good enough for abstracts. |
| Demo questions | **Decided:** Pick 3 from the PRD user stories (bone-fracture sensors, bridge degradation, prosthetic grip) | They each span two or three disciplines. |
| Hosting | **Decided:** Frontend on Vercel, backend on Render | Free tiers, deploy from GitHub. |
| Semantic Scholar key | Request one now; work without it until it arrives | The keyless rate limit is low and shared. |

## Friday 18 December (tonight): set up

| Toronto | PKT | Block | Deliverable | PRD |
|---|---|---|---|---|
| 10:30 PM to 12:30 AM | 8:30 to 10:30 AM Sat | **Decisions and scaffold** | Add keys to `.env`. FastAPI app with `/health`, settings from `.env`, pytest running. Vite + React + TypeScript + Tailwind + React Router + TanStack Query app shell with empty pages. Common `Paper` and `PaperMetrics` schemas in Python, mirrored in `frontend/src/types/`. | M0 |

## Saturday 19 December: build the MVP

| Toronto | PKT | Block | Deliverable | PRD |
|---|---|---|---|---|
| 9:00 AM to 12:00 PM | 7:00 to 10:00 PM | **Source connectors** | Async `httpx` connectors for OpenAlex, Semantic Scholar, arXiv and PubMed, all returning `Paper`. Parallel search, deduplicate by DOI (then title), discipline tagging (OpenAlex concepts plus keyword rules). `GET /search` endpoint. Tests with mocked HTTP. | M1, F1, F2, F4 |
| 12:00 to 12:45 PM | | Break | | |
| 12:45 to 3:30 PM | 10:45 PM to 1:30 AM | **Core pages** | Search page (question box, discipline filter, example questions). Results page (cards grouped by discipline with year, venue, citations; sort by relevance, citations or year; basic filters). Paper details page (abstract, metadata, links). | M4, F11, F12 |
| 3:30 to 6:30 PM | 1:30 to 4:30 AM Sun | **LLM and semantic layer** | LLM wrapper. Query expansion into discipline-specific synonyms. Embed abstracts into ChromaDB and rerank results by similarity. Per-paper structured summary (objective, method, results, limitations). RAG answer at the top of Results with inline citations that link only to retrieved papers. AI labels in the UI. | M2, M3, F3, F5, F6 |
| 6:30 to 7:30 PM | | Dinner | | |
| 7:30 to 10:00 PM | 5:30 to 8:00 AM Sun | **Metrics and reviews** | Citation metrics from OpenAlex and Semantic Scholar, each tagged with source and fetch time. Citations-per-year chart (Recharts) on Paper details. SQLite tables for reviews and metric cache. Human reviews (1 to 5 stars plus text) and an AI review, shown side by side and labelled. | M5, F11, F13, F16, F17 |
| 10:00 to 11:00 PM | 8:00 to 9:00 AM Sun | **Checkpoint: first deploy** | Backend on Render, frontend on Vercel, the three demo questions run end to end on the live site. Update README setup commands. | |
| 11:00 PM to 1:00 AM | 9:00 to 11:00 AM Sun | **Should features** (optional late block) | Terminology translation (click a term on Paper details). Insights page: cross-field connections, transferable methods and gaps. Citation export in IEEE, APA, Vancouver and BibTeX. | M6, F7, F8, F9 |

**Saturday 11:00 PM checkpoint:** every Must feature works (F1 to F6, F11 to F13, F16, F17) and is live. This version is submittable on its own.

## Sunday 20 December: polish and submit

| Toronto | PKT | Block | Deliverable | PRD |
|---|---|---|---|---|
| 7:30 to 9:30 AM | 5:30 to 7:30 PM | **Finish Should features, then stretch** | Finish anything left from the Should block. Then, in this order and stopping at 9:30: Analytics dashboard (publications per year by discipline, top-cited papers, open-access share); About page (data sources and how each metric is calculated); interdisciplinary reach chart. | M6, M7, F15, F19 |
| **9:30 AM** | **7:30 PM** | **Feature freeze** | | |
| 9:30 to 10:45 AM | 7:30 to 8:45 PM | **Evaluation and fixes** | Run 10 to 20 cross-domain questions from `eval/questions/`. Record precision@10, summary accuracy spot checks, citation correctness (every ID resolves) and time saved. Fix the worst bugs. Save numbers in `eval/results/`. | M8, PRD section 11 |
| 10:45 to 11:15 AM | 8:45 to 9:15 PM | **Final deploy** | Redeploy, run the demo questions on the live site, warm the caches. | |
| 11:15 AM to 12:45 PM | 9:15 to 10:45 PM | **Demo material** | Record a 3 to 5 minute demo video. Update the pitch deck with screenshots and evaluation numbers. Final README (screenshots, live link, setup, evaluation table). Add a session entry to SESSIONS.md. | M8 |
| 12:45 to 1:15 PM | 10:45 to 11:15 PM | **Submit** | Fill in the submission form with the repo link, live link, video and slides. Check every link from a private window. | |
| 1:15 to 1:59 PM | 11:15 to 11:59 PM | Buffer | For anything that went wrong. | |

## If we fall behind: what to cut, in order

1. Citation network, Compare and Research assistant pages (F20, F21, F10). Already outside the plan.
2. Library page (F23); keep citation export on Paper details instead. (Library is outside the plan unless time is left.)
3. Analytics dashboard (F19).
4. Interdisciplinary reach and field-normalised impact (F15, F14).
5. ChromaDB: rerank with in-memory embeddings instead of a vector database.
6. PubMed or arXiv connector, keeping OpenAlex and Semantic Scholar (which also carry the metrics).

Never cut: real citations only (no invented papers), metric source labels, and AI-generated labels. These are rules in [CLAUDE.md](CLAUDE.md).

## Risks to watch

| Risk | Early sign | Response |
|---|---|---|
| Semantic Scholar rate limits (HTTP 429) | Searches fail or slow down | Cache every response in SQLite; fall back to OpenAlex for metrics. |
| LLM is slow, hits limits or costs too much | Summaries take more than 30 seconds, or spend climbs | Summarise only the top 5 papers on Results and generate the rest when a paper is opened; cache every summary and AI review in SQLite; use `low` effort for summaries. |
| Render free tier sleeps | First request after idle takes 30+ seconds | Open the site a few minutes before the demo; mention it in the README. |
| `sentence-transformers` is too heavy for Render free tier | Deploy runs out of memory | Use a smaller embedding model or skip semantic rerank on the hosted version. |
| Deployment eats the evening | Saturday deploy not done by midnight | Submit with local setup plus demo video; retry deploy Sunday morning. |
