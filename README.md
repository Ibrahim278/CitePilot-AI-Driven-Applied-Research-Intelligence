# QuillVerge AI: Applied Research Intelligence

> **Where research fields converge.** One research assistant that breaks down the walls between engineering and health disciplines.

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg?logo=python&logoColor=white)](https://www.python.org/)
[![Status](https://img.shields.io/badge/status-hackathon%20MVP-orange)](#roadmap)
[![Built with Claude Code](https://img.shields.io/badge/built%20with-Claude%20Code-8A2BE2)](https://claude.com/claude-code)

Built for the **Pak Angels Hackathon**. See the full [Product Requirements Document](PRD.md).

---

## The problem

Many important breakthroughs happen where fields meet: biomedical devices (Health Care + Electrical), smart infrastructure (Civil + Electrical), or prosthetics and robotics (Mechanical + Health Care). But research is split up by discipline. Each field has its own journals, databases and vocabulary, so it is hard for researchers to find useful work outside their own area. The same idea can even have different names, such as "fatigue failure" in Mechanical and "material degradation" in Civil, so ordinary keyword search misses it. The result is duplicated work and slower innovation.

## Proposed solution

QuillVerge is an AI-powered, **multi-page research web app** that works across **Mechanical, Civil, Electrical and Health Care**. You ask a research question in plain language. QuillVerge searches several sources at once (such as IEEE Xplore, PubMed, arXiv, Semantic Scholar and OpenAlex), finds relevant studies from different disciplines, explains them in a common language, and shows how much impact each paper has had through citation metrics, reviews, graphs and visuals.

### Key features

**Search and understanding**

- **Cross-domain search**: finds related work across fields even when they use different terms for the same idea.
- **Terminology translation**: explains technical terms from one field so researchers from another field can understand them.
- **Automatic summaries**: gives each paper's objective, method, results and limitations.
- **Interdisciplinary insight discovery**: shows how methods or results from one field could solve problems in another, and points out unexplored research gaps.
- **Source-backed answers**: uses Retrieval-Augmented Generation (RAG), so every answer cites real sources.
- **Research assistant chat**: ask follow-up questions about a set of papers and get cited answers.

**Paper metrics and analytics**

- **Citation metrics**: total citations, influential citations, references, and citations per year for every paper.
- **Citation trend graphs**: line and bar charts of how many times each paper has been cited, year by year.
- **Field-normalised impact**: compares a paper's citations with others from the same field and year, where the data source provides it.
- **Interdisciplinary reach**: shows which disciplines cite a paper, so you can see how far an idea has travelled beyond its home field.
- **Human and AI reviews**: every paper page shows two kinds of review side by side.
  - **Human reviews**: 1 to 5 star ratings and written reviews from QuillVerge users, plus public peer reviews where available (for example from OpenReview).
  - **AI reviews**: an AI-generated critical review of the paper's strengths, weaknesses, limitations and how well the evidence supports its claims, clearly labelled as AI-generated.
- **Topic analytics dashboard**: publications per year by discipline, most-cited papers, top authors and venues, and open-access share for any search.
- **Paper comparison**: put two to four papers side by side with their metrics and citation trends.
- **Citation network map**: an interactive graph of how papers and disciplines cite each other.

**Organise and export**

- **Library and collections**: save papers into collections and add your own notes.
- **Citation generation**: exports references in IEEE, APA, Vancouver, BibTeX and other formats, one at a time or for a whole collection.
- **Chart export**: download any chart as an image for slides or reports.

### App pages

| Page | What it shows |
|---|---|
| **Landing** | Tagline, search box with the demo questions, the four fields, how it works, features and data sources. |
| **Search** | Question box, discipline filters (Mechanical, Civil, Electrical, Health Care), example questions and recent searches. |
| **Results** | Papers grouped by discipline, each card with a short summary, year, venue and citation count. Sort by relevance, citations or year, and filter by year range, open access or minimum citations. |
| **Paper details** | Full AI summary, key metrics, citations-per-year chart, who cites it by discipline, human reviews and ratings alongside the AI review, term explanations, related papers and citation export. |
| **Insights** | Cross-field connections, transferable methods and unexplored research gaps for the current topic. |
| **Analytics dashboard** | Topic-level graphs: publications over time per discipline, top-cited papers, citation growth, top authors and venues, open-access share. |
| **Citation network** | Interactive map of papers (sized by citations, coloured by discipline) and the links between them. |
| **Compare** | Two to four papers side by side: metrics table, overlaid citation trends and AI-written differences. |
| **Research assistant** | Chat that answers questions using only the papers in your results or library, with inline citations. |
| **Library** | Saved collections, personal notes, bulk citation export. |
| **About** | How QuillVerge works, data sources and how metrics are calculated. |

### Who it is for

Students, engineers, healthcare professionals and researchers who want to find new ideas, judge which papers matter most, avoid duplicate work and speed up innovation across fields.

## How it works

```mermaid
flowchart LR
    Q([Plain-language question]) --> P[LLM query planner<br/>expands terms per field]
    P --> S[Parallel search<br/>arXiv · Semantic Scholar · PubMed · IEEE · OpenAlex]
    S --> V[(Vector DB<br/>semantic matching)]
    S --> M[Metrics service<br/>citations · trends · reviews]
    V --> L[LLM + RAG<br/>summaries · term translation · insights]
    L --> UI[Multi-page React app<br/>results · charts · network · library]
    M --> UI
```

## Tech stack

| Layer | Technology |
|---|---|
| Languages | **Python 3.10+** (backend), **TypeScript** (frontend) |
| AI model | **Large Language Model** via API (provider kept swappable) |
| Retrieval | Local `all-MiniLM-L6-v2` embeddings (fastembed, ONNX) that rerank results by meaning; vectors kept in memory, ChromaDB only if we outgrow that |
| Frontend | **React** (with Vite), React Router for pages, Tailwind CSS for styling |
| Charts and visuals | Recharts for line and bar charts, a force-directed graph library (such as react-force-graph or Cytoscape.js) for the citation network |
| Backend | **FastAPI** REST API |
| App database | SQLite (via SQLAlchemy) for the library, notes, reviews and cached metrics |
| Data sources | arXiv, Semantic Scholar, PubMed, IEEE Xplore, OpenAlex (citation counts by year), OpenReview (public peer reviews) |

### Frontend

A **React** multi-page app (built with Vite, routed with React Router) that users open in the browser. It talks to the backend over HTTP/JSON and covers every page in the [App pages](#app-pages) table above. Charts are interactive (hover for exact numbers, click a bar or node to open that paper) and can be downloaded as images.

We chose React for a polished, responsive interface that we can keep growing after the hackathon. Keeping it separate from the Python backend means the UI and the AI logic can be built in parallel.

### Backend

A **FastAPI** service, also in Python, that does all the heavy lifting. The frontend only calls its endpoints.

| Endpoint | Purpose |
|---|---|
| `GET /search` | **Built.** Search OpenAlex, Semantic Scholar, arXiv and PubMed in parallel, merge duplicates (DOI, arXiv ID, PubMed ID, then title), tag disciplines and rank. Filters: `disciplines`, `sources`, `year_from`, `year_to`, `open_access`, `min_citations`; `sort` = relevance, citations or year. Citation counts stay per source. Query expansion per discipline comes with the LLM block. |
| `POST /answer` | **Built.** Source-backed answer with inline [n] citations, written only from the papers whose ids you pass (the top results). Markers that do not match a passed paper are removed. |
| `GET /papers/{id}` | **Built.** One paper by QuillVerge id (`doi:…`, `arxiv:…`, `pmid:…`), with per-source metrics. Papers seen in a recent search load instantly. AI summary comes with the LLM block. |
| `GET /papers/{id}/summary` | **Built.** AI summary (objective, method, results, limitations) from the abstract, labelled AI-generated. |
| `GET /papers/{id}/metrics` | Citation count, influential citations, references, citations per year, field-normalised impact |
| `GET /papers/{id}/citing` | Papers that cite this one, with their disciplines (for interdisciplinary reach) |
| `GET /papers/{id}/reviews` | **Built.** Human reviews: average stars, count and each review. Stored in SQLite. Public peer reviews are a stretch goal. |
| `POST /papers/{id}/reviews` | **Built.** Add a 1 to 5 star rating, text and an optional name. Only papers a source can return can be reviewed. |
| `GET /papers/{id}/public-reviews` | **Built.** Reviews by others that are already published, with links: journal peer reviews, decision letters and author responses registered in Crossref, and preprint evaluations found through Europe PMC (Sciety). Most papers have none. |
| `GET /papers/{id}/ai-review` | **Built.** AI review from the abstract: strengths, weaknesses, limitations and an evidence rating (strong, moderate, weak, unclear). Labelled AI-generated and never mixed with human reviews. |
| `POST /translate-term` | Explain a term from one field in the language of another |
| `POST /insights` | Suggest cross-field methods and unexplored research gaps |
| `POST /analytics` | Topic-level statistics for the dashboard |
| `POST /network` | Nodes and links for the citation network map |
| `POST /compare` | Side-by-side metrics and differences for two to four papers |
| `GET/POST /library` | Saved collections and notes |
| `POST /citations` | Format selected papers as IEEE, APA, Vancouver or BibTeX |

Inside the backend: source connectors, a metrics service that merges and caches citation data, an embedding layer that reranks results by meaning, the LLM agent that plans queries and reasons over results, the review store, and the citation formatter.

The exact choices are tracked in the [PRD](PRD.md#10-tech-stack) and may change as we build.

## Built with Claude Code

This project is being built for the **Pak Angels Hackathon**, which has a tight deadline. To move fast, we are using [Claude Code](https://claude.com/claude-code), Anthropic's agentic coding tool, to help with planning, writing code, documentation and testing. All AI-assisted work is reviewed by the team before it is merged. Project rules for Claude Code live in [CLAUDE.md](CLAUDE.md), and every work session is logged in [SESSIONS.md](SESSIONS.md).

## Evaluation

We will measure QuillVerge on:

- **Search relevance**: are the returned papers actually useful for the question?
- **Summary accuracy**: do summaries match the source papers?
- **Cross-field connections**: how well does it link work between disciplines?
- **Research time saved**: how much faster is it than searching manually?
- **Metric accuracy**: do citation counts and trends match the original data sources?

Targets are in the [PRD](PRD.md#11-evaluation-and-success-metrics).

## Getting started

> The starter apps are set up (a `/health` endpoint and empty pages). Features land through Saturday 19 December; see [ROADMAP.md](ROADMAP.md).

```bash
git clone https://github.com/Ibrahim278/QuillVerge-AI-Applied-Research-Intelligence.git
cd QuillVerge-AI-Applied-Research-Intelligence
```

Prerequisites: Python 3.10+ and Node.js 24 (22.22+ also works; the frontend tests need it, though the app itself runs on Node 20.19+).

**Backend** (terminal 1, API docs at http://localhost:8000/docs):

```bash
cp .env.example .env   # then add your API keys
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
pytest                 # run the tests
```

**Frontend** (terminal 2, app at http://localhost:5173):

```bash
cd frontend
npm install
npm run dev
npm test               # also: npm run lint, npm run build
```

Environment variables (one `.env` at the repo root serves both apps):

```env
ANTHROPIC_API_KEY=your_anthropic_api_key   # Claude Opus 5.5 for summaries, answers and AI reviews
SEMANTIC_SCHOLAR_API_KEY=optional
OPENALEX_EMAIL=optional  # joins OpenAlex's faster "polite pool"
IEEE_XPLORE_API_KEY=optional
NCBI_API_KEY=optional   # PubMed
VITE_API_URL=http://localhost:8000   # where the frontend finds the backend
```

## Project structure

Starter folders exist for every component. Each one has a README that says what goes in it.

```text
QuillVerge/
├── frontend/                  # React + Vite + TypeScript multi-page app
│   ├── public/                # Static assets
│   └── src/
│       ├── pages/             # Search, Results, Paper, Insights, Analytics,
│       │                      # Network, Compare, Assistant, Library, About
│       ├── components/        # Paper cards, metric tiles, review widgets, filters
│       ├── charts/            # Citation trends, discipline breakdown, network graph
│       ├── api/               # Typed client for the backend endpoints
│       ├── types/             # Shared TypeScript types
│       └── styles/            # Tailwind and global styles
├── backend/
│   ├── app/
│   │   ├── api/               # FastAPI routers
│   │   ├── agent/             # Query planner and reasoning loop
│   │   ├── llm/               # Swappable LLM provider wrapper and prompts
│   │   ├── sources/           # arXiv, Semantic Scholar, PubMed, OpenAlex, IEEE, OpenReview
│   │   ├── retrieval/         # Embeddings and vector DB
│   │   ├── metrics/           # Citation metrics: merge, normalise, cache
│   │   ├── reviews/           # Human reviews and AI reviews
│   │   ├── insights/          # Cross-field insights and term translation
│   │   ├── analytics/         # Topic dashboard and citation network data
│   │   ├── citations/         # IEEE / APA / Vancouver / BibTeX formatting
│   │   ├── db/                # SQLite models: library, notes, reviews, cache
│   │   ├── schemas/           # Pydantic models
│   │   └── core/              # Settings and logging
│   ├── tests/
│   └── requirements.txt
├── eval/                      # Evaluation questions, scripts and results
├── docs/                      # Extra documentation
├── .env.example               # Environment variable template
├── CLAUDE.md                  # Guidance for Claude Code and contributors
├── SESSIONS.md                # Log of work sessions and decisions
├── PRD.md
└── README.md
```

## Roadmap

The hour-by-hour plan to the deadline is in [ROADMAP.md](ROADMAP.md).

**MVP (hackathon)**

- [x] Project setup, PRD and README
- [x] Starter folders, CLAUDE.md and session log
- [x] FastAPI and React app scaffold (`/health`, settings, Claude wrapper, `Paper` schema, routed page shell, tests)
- [x] Search connectors (arXiv, Semantic Scholar, PubMed, OpenAlex) and `GET /search`
- [x] Cross-domain semantic search (AI query expansion and embedding rerank)
- [x] Summaries and RAG answers with citations
- [x] Multi-page React app: Search, Results and Paper details pages
- [ ] Citation metrics and citations-per-year charts
- [ ] Terminology translation and insight discovery
- [x] Human and AI reviews
- [ ] Citation export (IEEE, APA, Vancouver, BibTeX)
- [ ] Demo and evaluation results

**Stretch goals**

- [ ] Analytics dashboard and citation network map
- [ ] Compare page
- [ ] Library with collections and notes
- [ ] Research assistant chat
- [ ] IEEE Xplore connector and OpenReview peer reviews

## Acknowledgements

The initial idea builds on an open-source, MIT-licensed "AI Research Agent" prototype by Vaibhav Bhoyate ([vaibhavv-labs/AI-Research-Agent](https://github.com/vaibhavv-labs/AI-Research-Agent)), a small Python ReAct agent using Groq and web search.

## Team

- **Ibrahim** ([@Ibrahim278](https://github.com/Ibrahim278))

## License

To be decided by the team.
