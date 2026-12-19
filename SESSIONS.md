# Session log

A running record of the work sessions on QuillVerge AI: what was decided, what changed and what is still open. Add a new entry at the top of the log for every session.

**Entry template**

```markdown
## Session N: <short title> (YYYY-MM-DD)

**Goal:** what the session set out to do
**Decisions:** what was decided, and by whom
**Changes:** files, PRs
**Open questions / next steps:** what is left
```

---

## Session 12: Seven new features (2026-12-19)

**Goal:** Ibrahim asked to build all seven suggested features tonight, one PR each: citation export, term translation, Library, Compare, citation network, research assistant chat and a time-saved estimate.
**Decisions:**
- Insights checked on the live site after PR 23: 4 connections, 4 transferable methods and 4 gaps for "vibration sensors for structural damage", all cited.
- Citation export (F9): APA 7, IEEE, Vancouver and BibTeX, built in the browser from the paper record only. Volume and pages are not in the record, so they are left out and the panel says so. Copy or download (.txt, .bib). PR 24.
- Ibrahim chose to let Claude merge each feature PR once its tests pass.
- Term translation (F7): `GET /papers/{id}/terms?to=<field>&term=` on the Paper page. With no term, Claude picks up to 5 key terms, and any term that is not in the title or abstract is dropped. Each term gets a meaning, an explanation for the reader's field and that field's own words for it (left empty when there are none). It runs only when the user clicks Explain, to save AI calls. PR 25.
- Library (F23): collections and notes in browser localStorage (`quillverge.library.v1`), like search history, so there are no accounts and no server storage. Each saved paper keeps its record and metrics. You save from a result card or the Paper page, and you can create, rename and delete collections and export a collection's citations in any of the four styles. PR 26.
- Compare (F21): `/compare?ids=...` takes 2 to 4 papers, picked from the Library. It shows a metrics table with each number's source, an overlaid citations-per-year chart (OpenAlex only, PNG export) and a cited AI comparison from `POST /compare`, which must cite at least two of the papers or it is not shown. PR 27.
- Citation network (F20): `POST /network` reads the OpenAlex reference lists of a search's papers (batched filter queries, cached for a day). It draws a link when one paper cites another, and a dashed link when two share 2 or more references (the strongest 80 only). Nothing is inferred. The page uses a static d3-force layout (new dependency `d3-force`): circle size shows citations and colour shows the field. Hover highlights neighbours, click opens the paper, and the map exports as PNG. A real search linked 56 of 60 papers through OpenAlex. PR 28.
- Research assistant chat (F10): `POST /chat` takes up to 12 paper ids and the whole conversation (the browser keeps it, and the server stores nothing). Claude answers only from those abstracts with [n] citations. A reply that cites nothing is rejected, and when the papers don't cover the question it says so. The Assistant page chats about the current search (12 top papers across fields) or a Library collection. It is linked from Results and the Library. PR 29.
- Time saved (F25): a rough estimate under each search, worked out in the browser. Searching is queries × databases that answered × 3 min (our stated assumption), and screening is records found × 35 s, the mean time per abstract measured by Howard et al. 2020 (Environment International, doi:10.1016/j.envint.2020.105623). The formula and both sources are shown next to the result and on the About page. PR 30.
**Changes:** PRs 24 to 30, all merged by Claude after tests passed, as Ibrahim chose.
**Open questions / next steps:** check the new pages on the live site, then warm the demo questions after the last merge (each merge restarts Render and clears its cache).

## Session 11: Insights, Analytics and About pages (2026-12-19)

**Goal:** Ibrahim asked to build the Insights, Analytics and About pages, and for ideas for new features.
**Decisions:**
- Insights (F8) is a new `POST /insights` endpoint. Claude reads up to 12 top papers with abstracts, picked in turn from each field so every field in the results is represented, and returns cross-field connections, transferable methods and research gaps. Every item must cite a retrieved paper: unknown [n] markers are removed and items that cite nothing are dropped. The page also lists papers already tagged with two or more fields, from the tags (not AI).
- Analytics (F19, F22) is worked out in the browser from one search's results, so it needs no new endpoint: papers per year by field, citation growth (OpenAlex yearly counts only), field mix, top authors and venues, open-access share and the most-cited papers with each count's source. Charts download as PNG with their title, legend and source note.
- Insights and Analytics use the search in the URL, or the latest saved search when there is none, and can switch to any saved search. Results links to both. Insights are saved in the browser history like AI answers.
- About explains how QuillVerge works, each data source, how each metric is calculated, how AI content is labelled and where user data goes.
- The four field colours stay as the brand colours. Orange and green are close for some colour-blind readers, so charts always carry a legend, tooltips and white gaps between stacked segments.
**Changes:** `backend/app/insights/discover.py`, `backend/app/api/insights.py`, insight prompts and schemas, `frontend/src/pages/{Insights,Analytics,About}Page.tsx`, `frontend/src/charts/` (topic stats, stacked chart, PNG export), tests, README, PRD.
**Open questions / next steps:** Check Insights live after merge (the cloud container has no Anthropic key). Ibrahim to pick which suggested features to build next.

## Session 10: Keep the Render backend awake (2026-12-19)

**Goal:** Ibrahim asked to solve the Render free server going to sleep, so judges opening the site do not wait a minute for the first request.
**Decisions:**
- A scheduled GitHub Actions workflow pings `https://quillverge-api.onrender.com/health` every 10 minutes (15-minute sleep limit, with room for GitHub's schedule delays). It allows 90 s and 3 retries per ping in case the server was already asleep.
- Chosen over Render's paid Starter plan ($7/month), which would also fix it: the free route costs nothing, and the repo is public so Actions minutes are free. An external uptime monitor would also work but needs another account.
- Render gives each workspace 750 free instance hours a month; one always-on service uses about 744 in a 31-day month. A second free service in the same workspace would run the hours out.
- Staying awake also means fewer restarts, so the server's SQLite cache (reviews, cached answers) lasts longer. Deploys still wipe it.
- The frontend already calls `/health` on every page (the API status badge), so a visitor's first page view starts waking the server early if it ever sleeps.
**Changes:** `.github/workflows/keep-render-awake.yml`, README, docs/DEPLOY.md.
**Open questions / next steps:** Scheduled runs start only once the workflow is on `main`. Check the Actions tab after merge for green runs.

## Session 9: Search history and deployment docs (2026-12-19)

**Goal:** Ahead of schedule, so Ibrahim asked to try finishing tonight: document the live deployment in the README, update this log, and add search history so a question that already returned results can be revisited without searching again.
**Decisions:**
- History (PRD F24) lives in the browser's `localStorage`, not the backend. Render's disk resets on every deploy, there are no user accounts, and each visitor's searches stay private to them.
- Each entry saves the full search response and the AI answer, so opening a past search shows it at once with no backend call. The key is the question plus its filters, so a different sort or field filter is its own entry.
- Keep the last 25 searches. If the browser runs out of space, the oldest are dropped. Answers are removed with their search.
- Results shows when the results were saved and a "Search again for fresh results" button. A new History page lists past searches (remove one, or clear all with an inline confirm), and the Search page shows the five most recent.
- README now has the live URLs at the top and a Deployment section: hosts, auto-deploy on merge to `main`, settings, and free-tier behaviour (sleep, ~20 s new search, data reset on deploy).
**Changes:** `frontend/src/api/history.ts` (+ tests), `HistoryList`, `HistoryPage`, `useSearch`/`useAnswer` read and write history, nav link, README, docs/DEPLOY.md, PRD F24.
**Open questions / next steps:** run a 10 to 20 question evaluation (PRD section 11); next features from ROADMAP.md (term translation, insights, citation export).

## Session 8: Deployment prep (2026-12-19)

**Goal:** Prepare the first deploy (Render backend, Vercel frontend), per the 10 PM checkpoint in ROADMAP.md.
**Decisions:**
- Measured memory with the embedding model loaded: it climbed to about 400 MB. One ONNX thread, batches of 16 and `MALLOC_ARENA_MAX=2` keep it near 370 MB, inside Render's 512 MB free tier. Fallback if it still runs out: `SEMANTIC_RERANK=false`.
- The server now loads the embedding model in the background at startup, so `/health` answers at once and the first search is not slowed by the download.
- New optional `CORS_ORIGIN_REGEX` so Vercel preview URLs can call the API.
- Results shows a hint after 12 seconds that a sleeping free server can take up to a minute.
- Deployment steps written up in `docs/DEPLOY.md`. Ibrahim has to connect the repo and add keys in the Render and Vercel dashboards himself.
- After the first Render deploy, new searches took 40 to 61 s: embedding ~150 full abstracts is slow on the free CPU. Rerank now embeds only the top 50 results by fusion score, using the title and first 700 characters. Locally that cut embedding time from 9.0 s to 1.6 s. The rest keep their source order below the reranked ones.
- `CORS_ORIGINS` was saved on Render with a trailing slash, which blocked the live site. The backend now drops a trailing slash from each origin.
**Open questions / next steps:** Ibrahim deploys (Render first, then Vercel, then set `CORS_ORIGINS`). Then run the three demo questions on the live site.

## Session 7: README refresh (2026-12-19)

**Goal:** Ibrahim asked to update the README after PRs 15 to 17.
**Changes:** README: a "What works today" section with three screenshots (copied to `docs/screenshots/`), an updated architecture diagram, the real stack (Claude Opus 5.5, fastembed, `sqlite3`, Crossref and Europe PMC), built and planned endpoints marked, setup notes (model download, API credit, new env switches) and the roadmap ticks.
**Open questions / next steps:** First deploy (Render + Vercel), then the Should features.

## Session 6: Metrics cache and reviews (2026-12-19)

**Goal:** Saturday's metrics and reviews block (M5, F16, F17). The citation metrics and chart (F11, F13) already shipped in PR 15.
**Decisions:**
- **SQLite through the standard library `sqlite3`**, not SQLAlchemy: two small tables (`cache`, `reviews`), no new dependency. The file comes from `DATABASE_URL`. On Render's free tier the disk is wiped on each deploy or restart, so reviews there are demo data only.
- **What is cached in SQLite:** papers with their per-source metrics (24 hours), query expansions, AI summaries, AI reviews and answers. A restart no longer re-calls Claude for the same paper or question. Search results stay in memory for an hour.
- **Human reviews:** 1 to 5 stars, 3 to 2000 characters of text, optional name up to 60. Only a paper that a source can return can be reviewed. No accounts or moderation (hackathon scope).
- **AI review:** strengths, weaknesses, limitations and an evidence rating (strong, moderate, weak, unclear) with a reason, from the abstract only (`effort: low`). Refused without an abstract. Paper details shows human reviews and the AI review side by side, and only the AI card carries the AI-generated label.
- Test fixture now uses a fresh SQLite file per test and turns off rate-limit waits everywhere.
- Ibrahim asked to show existing reviews by others too (F18). Sources: **Crossref** (journals that publish peer review, such as eLife, SAGE, PeerJ, F1000 and Copernicus, link each review to the paper with `has-review`) and **Europe PMC** (a link to Sciety evaluations for preprints). We show the kind (peer review, editor assessment, decision letter, author response), reviewer names when public, date, source and a link; the text stays on the publisher's site. No reviews are seeded or invented, so most papers show "none published". **OpenReview was dropped**: its API makes guests pass a browser challenge, which we will not bypass. Crossref is case-sensitive in its relation filter, so we read `has-review` from the paper's own record instead.
**Changes:** `backend/app/db/store.py`, `reviews/ai_review.py`, `reviews/public.py`, `api/reviews.py`, `schemas/reviews.py`, `AIReview` schema and prompt, persistent caches in `agent/` and `sources/lookup.py`, 11 new tests (64 total). Frontend: `Stars`, `ReviewsSection`, review types, client and hooks, Paper page, one new route test (8 total). README.
**Open questions / next steps:** Check the AI review live on the Mac. Then the 10 PM checkpoint: first deploy (Render + Vercel).

## Session 5: LLM and semantic layer (2026-12-19)

**Goal:** Saturday's third block from ROADMAP.md (M2, M3, F3, F5, F6): query expansion, semantic rerank, per-paper AI summaries and a cited answer on Results.
**Decisions:**
- **Embeddings run through fastembed (ONNX), not sentence-transformers.** Same `all-MiniLM-L6-v2` model, but about 200 MB installed instead of several GB with torch, so it fits Render's free tier. Vectors stay in memory instead of ChromaDB (ROADMAP cut list, item 5), because each search reranks under 100 papers. Rerank score = 0.7 x normalised cosine similarity + 0.3 x normalised source-rank fusion. On "bridge degradation" it moved bridge papers above image-restoration and protein papers.
- **Query expansion:** Claude (`effort: low`) returns up to 4 terms per field and 2 or 3 extra queries. The extra queries run on OpenAlex only (no tight rate limit) and join the rank fusion. The terms are shown on Results under an AI-generated label. With no key, search works as before.
- **Summaries** (`GET /papers/{id}/summary`, `effort: low`) are written from the abstract only and refused when there is no abstract.
- **Cited answer** (`POST /answer` with the question and paper ids, `effort: medium`): the frontend sends the top 8 papers by relevance that have abstracts. The backend numbers them, removes any [n] that is not one of them, and rejects an answer that cites none. Each [n] in the UI links to that paper.
- All AI content carries `ai_generated`, the model and the time, and the UI shows an "AI-generated" label. Everything is cached in memory for now.
- Plain `pytest` now works (`pythonpath = .` in `pytest.ini`); it failed on Ibrahim's Mac.
- A live test on the Mac found that any Anthropic API error (there: "credit balance is too low") crashed `/search` with a 500. The LLM wrapper now turns every `anthropic.APIError` into `LLMError`, so search carries on without expansion and the AI panels show the reason.
**Changes:** `backend/app/retrieval/` (`embeddings`, `rerank`), `backend/app/agent/` (`expand`, `summarize`, `answer`, `json_reply`), `llm/prompts.py`, `schemas/ai.py`, `api/answer.py`, summary route, 17 new tests with a fake LLM and embedder. Frontend: `AiLabel`, `AiAnswerPanel`, `ExpansionTerms`, `AiSummary`, Results and Paper pages, updated tests. README, PRD, ROADMAP, `.env.example`, `requirements.txt` (fastembed replaces chromadb and sentence-transformers).
**Open questions / next steps:** Check the AI features live with the real key on the Mac (the cloud container has no key). Next: metrics and reviews (SQLite cache, human reviews, AI review).

## Session 4: Saturday build, connectors and core pages (2026-12-19)

**Goal:** Saturday's first two blocks from ROADMAP.md: source connectors with `GET /search` (M1, F1, F2, F4), then the Search, Results and Paper details pages (M4, F11, F12).
**Decisions:**
- Each connector returns `Paper` plus that source's own `PaperMetrics`. `/search` returns `SearchResult` (paper, list of per-source metrics, score), so citation counts from OpenAlex and Semantic Scholar are never mixed. Sorting and the "minimum citations" filter read OpenAlex first, then Semantic Scholar, and the UI names the source.
- Duplicates merge on DOI, arXiv ID, PubMed ID, then normalised title (20+ characters). Ranking uses reciprocal rank fusion across sources plus a small bonus for query words. LLM query expansion and embedding rerank (next block) build on this.
- Disciplines come from source field labels (OpenAlex topics, Semantic Scholar's own classifier labels, arXiv `eess`) plus keyword rules (one title hit, or three abstract hits). PubMed papers fall back to Health Care only when nothing else matches, because PubMed also indexes engineering journals such as Sensors. Semantic Scholar's "external" labels are ignored: they marked a bridge review as Medicine.
- Responses are cached in memory for an hour. A failing source is reported in `sources` and does not fail the search. The SQLite cache comes with the metrics block.
- `GET /papers/{id}` looks up a paper by DOI (OpenAlex + Semantic Scholar), PubMed ID (OpenAlex + PubMed), arXiv ID (arXiv + Semantic Scholar) or a source id. Papers from recent searches are served from memory.
- Results page: filters (fields, sort, year range, minimum citations, open access) live in the URL. Two views: "By field" (default, one section per discipline; a paper can appear in more than one) and "Ranked list". Paper details: authors, venue, DOI/arXiv/PubMed links, abstract, one block of metric tiles per source with fetch time, and the OpenAlex citations-per-year bar chart (so F13 is mostly done).
- Live check on the three demo questions: OpenAlex, arXiv and PubMed work. Keyless Semantic Scholar answered HTTP 429 almost every time, even with two retries, so a Semantic Scholar API key is needed for the demo. arXiv falls back from all words to any word when the strict query finds nothing.
- Ibrahim asked which Semantic Scholar endpoints we use, for the key request: `/graph/v1/paper/search` and `/graph/v1/paper/{id}` now; `/paper/batch`, `/paper/{id}/citations`, `/paper/{id}/references` and maybe recommendations later.
**Changes (PR 15):** `backend/app/sources/` (`base`, `openalex`, `semantic_scholar`, `arxiv`, `pubmed`, `disciplines`, `aggregate`, `lookup`), `schemas/search.py`, `api/search.py`, `api/papers.py`, 26 new backend tests with recorded fixtures. Frontend API client and hooks, `PaperCard`, `DisciplinePicker`, `DisciplineBadge`, `CitationCount`, `SourceStatusBar`, `CitationsByYearChart`, the three pages and 7 route tests. README.
**Open questions / next steps:** Add `SEMANTIC_SCHOLAR_API_KEY` when it arrives. Next: LLM and semantic layer (query expansion, embedding rerank, per-paper summaries, RAG answer with AI labels).

## Session 3: FastAPI and React scaffold (2026-12-19)

**Goal:** Do the Friday-night block from ROADMAP.md (milestone M0): starter backend and frontend that run, with tests.
**Decisions:**
- One `.env` at the repo root serves both apps. `LLM_API_KEY` is now `ANTHROPIC_API_KEY`.
- The LLM wrapper (`backend/app/llm/client.py`) calls Claude Opus 5.5 through the async `anthropic` SDK with `effort` set from settings (default `medium`). It turns on Anthropic's server-side refusal fallback, so a declined request is retried on a fallback model in the same call. Other code depends only on the `LLMClient` protocol, so the provider can be swapped.
- Core backend packages are pinned (FastAPI, Pydantic, httpx, anthropic). `requirements-dev.txt` adds pytest. ChromaDB and sentence-transformers stay unpinned until Saturday's retrieval block.
- Frontend: Vite + React 19 + TypeScript (strict) + Tailwind v4 + React Router + TanStack Query + Recharts, tested with Vitest and linted with oxlint.
- Pages built as placeholders only for the planned pages: Search (working form and the three demo questions), Results, Paper details, Insights, Analytics and About. Citation network, Compare, Assistant and Library are left out until there is time.
- Ibrahim asked for a landing page and a favicon. The landing page is now at `/` (hero with the tagline and the search box, the four fields, how it works, features, data sources and AI labelling) and the Search page moved to `/search`. The favicon is four coloured lines (one per field) converging on a pen nib, with PNG, Apple touch and web manifest icons. Added to the PRD page list.
- The frontend needs Node 22.22+ or 24 (Vitest and jsdom fail on Node 20).
- Hosting config added: `render.yaml` for the backend on Render and `frontend/vercel.json` for the frontend on Vercel.
**Changes:** `backend/app/main.py`, `core/config.py`, `api/health.py`, `llm/client.py`, `schemas/paper.py` (`Paper`, `PaperMetrics`), 8 backend tests; full `frontend/` app with `src/types/paper.ts` mirroring the schema, typed API client, layout and 3 route tests; README, CLAUDE.md, `.env.example` and folder READMEs updated with the real commands.
**Open questions / next steps:** Add `ANTHROPIC_API_KEY` to `.env`. Saturday 9 AM: source connectors (OpenAlex, Semantic Scholar, arXiv, PubMed) and `GET /search`. Watch whether sentence-transformers fits on Render's free tier.

## Session 2: Development roadmap (2026-12-19)

**Goal:** Plan the build from now until the submission deadline (Sunday 20 December, 11:59 PM PKT).
**Decisions:** Added [ROADMAP.md](ROADMAP.md): times in Toronto time with PKT alongside. Scaffold Friday night, build and deploy every Must feature by 11:00 PM Saturday, feature freeze at 9:30 AM Sunday, submit by 1:15 PM Sunday (11:15 PM PKT). Ibrahim chose Claude for the LLM (Claude Opus 5.5 via the `anthropic` SDK). He also confirmed local sentence-transformers embeddings, Vercel (frontend) and Render (backend) for hosting, and three demo questions from the PRD user stories.
**Changes:** ROADMAP.md, README roadmap link, this entry.
**Open questions / next steps:** Scaffold the FastAPI and React apps.

## Session 1: Project kickoff, docs and repo setup (2026-12-16)

**Goal:** Turn the project idea into a written plan and a starter repository for the Pak Angels Hackathon.

**Inputs**

- The project description (cross-disciplinary research assistant for Mechanical, Civil, Electrical and Health Care).
- An open-source, MIT-licensed "AI Research Agent" prototype by Vaibhav Bhoyate (a small Python ReAct agent using Groq and DuckDuckGo search), used as the base idea and credited in the README and PRD.

**Work done, in order**

| Step | Change | PR |
|---|---|---|
| 1 | Wrote the first PRD and starter README (title, problem, solution, tech stack, Claude Code note, setup, roadmap). | #1 |
| 2 | Renamed the project from NexusAI to Fieldbridge. | #2 |
| 3 | Renamed to CiteLab, because companies already use the name Fieldbridge. | #3 |
| 4 | Renamed to CitePilot, because a research paper already uses the name CiteLab. | #4 |
| 5 | Renamed to QuillVerge and added the tagline "Where research fields converge". A web search found nothing else using the name. | #5 |
| 6 | Set the full title to **QuillVerge AI: Applied Research Intelligence**. The repo name stayed `QuillVerge-AI-Driven-Applied-Research-Intelligence`. | #6 |
| 7 | Described the frontend and backend separately in the README (FastAPI backend with planned endpoints). | #7 |
| 8 | Chose **React (with Vite)** for the frontend instead of Streamlit. | #8 |
| 9 | Planned a **multi-page app** with paper metrics: citation counts, citations-per-year graphs, interdisciplinary reach, reviews, analytics dashboard, citation network, compare and library. Added OpenAlex and OpenReview as data sources. PRD v0.2. | #9 |
| 10 | Defined reviews as **human and AI reviews**, both must-have. PRD v0.3. | #10 |
| 11 | Added **PhD candidate** and **Research scientist** to the PRD's target users. | #11 |
| 12 | Added this session log, starter folders for every component, `CLAUDE.md`, `.env.example` and `.gitignore`. | #12 |

**Decisions**

- Name: QuillVerge AI, tagline "Where research fields converge".
- Stack: Python 3.10+ and FastAPI backend; React + Vite + TypeScript frontend; ChromaDB vector store; SQLite app database; LLM via a swappable API wrapper.
- Data sources: arXiv, Semantic Scholar, PubMed, OpenAlex, IEEE Xplore (if a key is available) and OpenReview.
- Reviews: human reviews (user ratings and written reviews, plus public peer reviews) shown next to an AI review.
- MVP pages first: Search, Results and Paper details. The other pages are stretch goals.
- Claude Code is used to move quickly because of the hackathon deadline. All AI-assisted work is reviewed before merging.

**Open questions / next steps**

1. Which LLM provider to use for the demo.
2. Whether IEEE Xplore API access arrives in time.
3. Which 3 to 5 demo questions to use.
4. Which stretch pages matter most for the demo.
5. Which license to use.
6. Next build step: scaffold the React app and the FastAPI app, then build the first source connectors (milestones M1 and M4 in the PRD).
