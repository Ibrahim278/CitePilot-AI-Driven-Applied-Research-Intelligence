# Product Requirements Document: QuillVerge AI

**Applied Research Intelligence**

| | |
|---|---|
| **Status** | Draft v0.3 |
| **Owner** | Ibrahim |
| **Event** | Pak Angels Hackathon |
| **Last updated** | 2026-12-16 |

---

## 1. Summary

QuillVerge is an AI-powered, multi-page research web app that works across engineering and health disciplines (Mechanical, Civil, Electrical and Health Care). A user asks a research question in plain language. QuillVerge searches several scholarly sources at once, finds relevant work from different fields, explains it in a common language, and points out how ideas from one field could solve problems in another. It also shows how much impact each paper has had, through citation metrics, citation-trend graphs, human and AI reviews, and topic-level analytics. Every answer is backed by real, cited sources.

## 2. Problem

Many important breakthroughs happen where fields meet:

- **Biomedical devices**: Health Care + Electrical
- **Smart infrastructure**: Civil + Electrical
- **Prosthetics and robotics**: Mechanical + Health Care

Research, however, is split up by discipline. Each field has its own journals, databases and vocabulary. As a result:

1. Researchers rarely find useful work outside their own area.
2. The same idea goes by different names in different fields (for example "fatigue failure" in Mechanical and "material degradation" in Civil), so keyword search misses it.
3. Teams duplicate work that another discipline has already done.
4. Reading papers from an unfamiliar field is slow because the terminology is unfamiliar.
5. When a search returns dozens of papers from unfamiliar fields, it is hard to tell which ones are influential, still growing in impact, or trusted by other researchers.

## 3. Goals and non-goals

### Goals

- G1. Let a user find relevant studies across at least four disciplines from a single plain-language question.
- G2. Match concepts across fields even when they use different terms.
- G3. Explain unfamiliar terms and summarise papers so a non-specialist can understand them.
- G4. Surface interdisciplinary connections and unexplored research gaps.
- G5. Ground every answer in real sources with correct citations (no hallucinated papers).
- G6. Help users judge a paper's impact and quality quickly, through citation metrics, citation trends over time, and human and AI reviews.
- G7. Present results as a clear multi-page app with interactive graphs and visuals, not just a list of links.

### Non-goals (for the hackathon MVP)

- Full-text access to paywalled papers (we work with abstracts and open-access text).
- Full user accounts with passwords, billing or multi-tenant deployment. The MVP uses a simple display name for reviews and a local library.
- Writing original papers or replacing peer review.
- Calculating our own citation counts from scratch; we use the counts that the data sources publish.
- Supporting every discipline; the MVP covers Mechanical, Civil, Electrical and Health Care.

## 4. Target users

| Persona | Need |
|---|---|
| **University student** | Quickly understand a topic, find related work in other fields, and pick the most cited papers for a project or thesis. |
| **Practising engineer** | Find proven, well-cited methods from adjacent disciplines before building something from scratch. |
| **Healthcare professional** | Discover engineering solutions (sensors, devices, materials) relevant to a clinical problem and see how established they are. |
| **Academic researcher** | Spot research gaps, track how a topic's citations are growing, and avoid duplicating work done elsewhere. |
| **PhD candidate** | Build a thorough, well-cited literature review across fields, confirm their research question is new, find the most influential papers to build on, and keep sources organised with notes and correct citations. |
| **Research scientist** | Track the state of the art and fast-growing work in and beyond their field, find methods from other disciplines to apply in their lab or R&D team, and judge evidence quality through metrics and human and AI reviews. |

## 5. User stories

1. As a student, I type "How can vibration sensors detect early bone fractures?" and get papers from Electrical, Mechanical and Health Care, each summarised in plain language.
2. As a civil engineer, I search "material degradation in bridges" and also see relevant "fatigue failure" studies from Mechanical engineering.
3. As a clinician, I click an unfamiliar term such as "piezoelectric transducer" and get a short explanation aimed at my field.
4. As a researcher, I ask "What methods from robotics could improve prosthetic grip control?" and get a list of transferable methods plus gaps nobody has explored yet.
5. As any user, I export the sources I used as citations in IEEE, APA, Vancouver or BibTeX format.
6. As a student, I sort results by citation count so I can read the most influential papers first.
7. As a researcher, I open a paper and see a graph of how many times it was cited each year, so I can tell whether interest is growing or fading.
8. As an engineer, I see which disciplines cite a paper, so I know whether its idea has already crossed into my field.
9. As any user, I read human reviews (other users' ratings and reviews, and any public peer reviews) next to an AI review of a paper's strengths and weaknesses before I spend time on it.
10. As a researcher, I open the analytics dashboard for my topic and see publications per year by discipline and the top-cited papers, authors and venues.
11. As a student, I compare three papers side by side, with their metrics and citation trends on one chart.
12. As a researcher, I explore a citation network map to find clusters of related work and the papers that bridge two fields.
13. As any user, I save papers into collections with notes and export the whole collection's citations at once.

## 6. Functional requirements

### Search and understanding

| ID | Feature | Description | Priority |
|---|---|---|---|
| F1 | **Natural-language query** | Accept a research question in plain English through the web UI. | Must |
| F2 | **Multi-source search** | Query several sources in parallel: arXiv, Semantic Scholar, PubMed, OpenAlex, and (where API access allows) IEEE Xplore and other engineering databases. | Must |
| F3 | **Cross-domain search** | Expand the query with field-specific synonyms and use semantic (embedding) search so related work is found even when terms differ. | Must |
| F4 | **Discipline tagging** | Label each result with its discipline(s) so users see where it came from. | Must |
| F5 | **Automatic summaries** | For each paper, give objective, method, results and limitations. | Must |
| F6 | **Source-backed answers (RAG)** | Generate the overall answer only from retrieved sources, with inline citations for each claim. | Must |
| F7 | **Terminology translation** | Explain a technical term from one field in the language of another field. Built on the Paper page. | Should |
| F8 | **Interdisciplinary insight discovery** | Show how methods or results from one field could solve problems in another, and highlight unexplored gaps. Built: the Insights page, from up to 12 top papers across fields, with every item cited. | Should |
| F9 | **Citation generation** | Export references in IEEE, APA, Vancouver, BibTeX and other common formats. Built: APA, IEEE, Vancouver and BibTeX on the Paper page. | Should |
| F10 | **Research assistant chat** | Multi-turn chat that answers only from the papers in the current results or library, with inline citations. Built: Assistant page, over a search or a Library collection. | Could |

### Paper metrics, reviews and analytics

| ID | Feature | Description | Priority |
|---|---|---|---|
| F11 | **Citation metrics** | For each paper show total citations, influential citations, reference count, publication year, venue and open-access status. | Must |
| F12 | **Results sorting and filters** | Sort results by relevance, citation count or year; filter by year range, discipline, open access and minimum citations. | Must |
| F13 | **Citations-per-year graph** | Line or bar chart of how many times a paper was cited each year, with hover for exact numbers. | Must |
| F14 | **Field-normalised impact** | Show how a paper's citations compare with papers from the same field and year, where the source provides it (for example OpenAlex's normalised citation metrics). | Should |
| F15 | **Interdisciplinary reach** | Break down the papers that cite this one by discipline, shown as a chart and a simple "reach" score (share of citations from outside the paper's own field). | Should |
| F16 | **Human reviews and ratings** | Users give a 1 to 5 star rating and a short written review; the paper page shows the average rating and reviews. | Must |
| F17 | **AI review** | LLM-generated assessment of strengths, weaknesses, limitations and how well the evidence supports the claims, based on the abstract and available text and clearly labelled as AI-generated. Shown next to the human reviews so users can compare them. | Must |
| F18 | **Public peer reviews** | Add public peer reviews to the human reviews where a source offers them (for example OpenReview for conference papers). | Could |
| F19 | **Topic analytics dashboard** | For a search, show publications per year by discipline, top-cited papers, citation growth, top authors and venues, and open-access share. Built: computed in the browser from the search results. | Should |
| F20 | **Citation network map** | Interactive graph of papers (sized by citations, coloured by discipline) and their citation links; click a node to open the paper. Built, with shared-reference links too. | Could |
| F21 | **Paper comparison** | Compare two to four papers side by side: metrics table, overlaid citation trends and an AI-written summary of differences. Built. | Could |
| F22 | **Chart export** | Download any chart as a PNG image. Built for the Analytics charts. | Could |

### Organise

| ID | Feature | Description | Priority |
|---|---|---|---|
| F23 | **Library and collections** | Save papers into named collections with personal notes; export a collection's citations. Built: kept in the browser. | Should |
| F24 | **Session history** | Keep the user's recent queries and results. Built: the last 25 searches, with results and AI answers, are saved in the browser and reopen without searching again. | Could |
| F25 | **Research time saved estimate** | Show a rough estimate of manual search time saved per query (used in evaluation). Built: on Results, with its assumptions and source shown. | Could |

## 7. Non-functional requirements

- **Accuracy**: no fabricated papers or citations. Every cited source must link to a real record (DOI, arXiv ID or PubMed ID). Metrics must come from a named data source.
- **Metric transparency**: every metric shows its source and when it was last updated, because citation counts differ between databases.
- **Latency**: first results in under 10 seconds for a typical query; full summary in under 30 seconds; a paper's metrics and charts in under 5 seconds (from cache after the first load).
- **Transparency**: users can always see which sources an answer came from, and AI-generated content (summaries, AI reviews) is labelled as such.
- **Usability**: consistent navigation across pages; charts readable on a laptop screen and usable on a tablet.
- **Accessibility**: charts have text labels and data tables as an alternative; colours are distinguishable for colour-blind users.
- **Respect for source terms**: use official APIs and follow their rate limits and terms of use; cache responses to reduce load.
- **Moderation**: user reviews are limited in length and can be hidden if abusive.
- **Security**: API keys live in environment variables and are never committed.
- **Portability**: runs locally with `pip install` for the backend and `npm install` for the frontend, one command each for the demo.

## 8. System overview

```mermaid
flowchart TD
    U([User]) --> UI[Multi-page React app]
    UI --> API[FastAPI backend]
    API --> QP[Query planner: LLM expands terms per discipline]
    QP --> S1[arXiv]
    QP --> S2[Semantic Scholar]
    QP --> S3[PubMed]
    QP --> S4[IEEE Xplore / others]
    QP --> S5[OpenAlex]
    S1 & S2 & S3 & S4 & S5 --> N[Normalise + deduplicate + tag discipline]
    N --> E[Embed abstracts]
    E --> V[(Vector DB)]
    V --> R[Semantic retrieval + rerank]
    R --> L[LLM: summaries, term translation, insights, AI review]
    N --> MS[Metrics service: citations, trends, reach]
    S6[OpenReview] --> RV[Review service]
    MS --> DB[(SQLite: cache, library, reviews)]
    RV --> DB
    L --> C[Citation formatter]
    C & MS & RV --> API
    API --> UI
```

### Components

1. **Multi-page web UI**: the pages listed in section 9.
2. **Query planner (agent)**: uses an LLM to rewrite the question into discipline-specific search queries and synonyms. Follows a ReAct-style loop (reason, search, observe, decide) similar to the existing prototype in our working folder.
3. **Source connectors**: one small Python module per source, all returning a common `Paper` schema.
4. **Vector store**: embeddings of abstracts for semantic retrieval across fields.
5. **LLM reasoning layer**: summaries, terminology translation, insight discovery and AI reviews, all constrained to retrieved context.
6. **Metrics service**: fetches citation counts, citations per year, citing papers and normalised impact; merges sources by DOI; caches results.
7. **Review service**: handles both kinds of review. Human reviews: stores user ratings and reviews, and pulls public peer reviews where available. AI reviews: asks the LLM reasoning layer for a critical review and caches it.
8. **Analytics service**: builds topic-level statistics and citation network data.
9. **Citation formatter**: turns `Paper` records into IEEE, APA, Vancouver and BibTeX strings.
10. **App database**: SQLite for the library, notes, reviews and metric cache.

### Core data model

| Entity | Key fields |
|---|---|
| `Paper` | id, DOI / arXiv ID / PubMed ID, title, authors, year, venue, abstract, URL, disciplines, open-access flag |
| `PaperMetrics` | paper id, citation count, influential citation count, reference count, citations by year, normalised impact, citing disciplines, source, updated at |
| `Review` | paper id, kind (human / AI), source (user / peer review / AI model), display name, rating (1 to 5, human only), text, created at |
| `Collection` | id, name, paper ids, notes |

## 9. Pages and navigation

| Page | Contents | Key features |
|---|---|---|
| **Landing** | Tagline, search box with example questions, the four fields, how it works, key features, data sources. | F1 |
| **Search** | Question box, discipline filters, example questions, recent searches. | F1, F24 |
| **Results** | Papers grouped by discipline; cards with summary, year, venue, citation count and rating; sort and filter controls. | F2 to F5, F11, F12 |
| **Paper details** | AI summary, metric tiles, citations-per-year chart, citing-disciplines chart, human reviews and ratings, AI review, term explanations, related papers, cite and save buttons. | F5, F7, F9, F11, F13 to F18 |
| **Insights** | Cross-field connections, transferable methods, research gaps. | F8 |
| **Analytics dashboard** | Publications per year by discipline, top-cited papers, citation growth, top authors and venues, open-access share. | F19, F22 |
| **Citation network** | Interactive force-directed graph of papers and citations. | F20 |
| **Compare** | Side-by-side metrics, overlaid citation trends, AI summary of differences. | F21 |
| **Research assistant** | Cited chat over current results or library. | F6, F10 |
| **Library** | Collections, notes, bulk citation export. | F9, F23 |
| **About** | How QuillVerge works, data sources and how each metric is calculated. | Metric transparency |

## 10. Tech stack

| Layer | Choice (MVP) | Notes |
|---|---|---|
| Languages | Python 3.10+ (backend), TypeScript (frontend) | |
| LLM | Claude Opus 5.5 via the Anthropic API (`anthropic` Python SDK) | Behind a thin wrapper so the provider can be swapped. |
| Orchestration | Plain Python agent loop, optionally LangChain or LlamaIndex | Keep it simple for the hackathon. |
| Embeddings | Sentence-transformers or provider embedding API | |
| Vector DB | In-memory vectors for now (each search reranks a few dozen papers); ChromaDB if needed | FAISS or Qdrant as alternatives. |
| Backend API | FastAPI | |
| App database | SQLite via SQLAlchemy | Library, notes, reviews, metric cache. Can move to PostgreSQL later. |
| Frontend | React (with Vite), React Router, Tailwind CSS | Decided: separate multi-page app that calls the backend API. |
| Data fetching | TanStack Query | Caching and loading states on the client. |
| Charts | Recharts | Line, bar and pie charts for metrics and analytics. |
| Network graph | react-force-graph or Cytoscape.js | Citation network map. |
| Data sources | arXiv API, Semantic Scholar API, PubMed E-utilities, IEEE Xplore API, OpenAlex API, OpenReview API | IEEE needs an API key. Semantic Scholar gives citation and influential-citation counts; OpenAlex gives citations by year for the last ten years. |
| Dev tooling | Claude Code, Git/GitHub | |

## 11. Evaluation and success metrics

The project description asks us to evaluate on the first five dimensions; the last two cover the new metrics features.

| Metric | How we measure it | MVP target |
|---|---|---|
| **Search relevance** | Precision@10 on a small hand-labelled set of 20 cross-domain questions. | ≥ 0.7 |
| **Summary accuracy** | Manual check that objective/method/results/limitations match the abstract. | ≥ 85% judged correct |
| **Cross-field connections** | Share of queries where results include at least two disciplines and a useful link between them. | ≥ 70% |
| **Citation correctness** | Every citation resolves to a real paper. | 100% |
| **Research time saved** | Compare time to find 5 relevant cross-field papers manually vs. with QuillVerge. | ≥ 50% faster |
| **Metric accuracy** | Spot-check citation counts for 20 papers against the source's own website. | 100% match the named source |
| **Usability** | Short task test with 5 users (find, judge and save the 3 most relevant papers). | Most users finish without help |

## 12. Milestones (hackathon timeline)

| Phase | Deliverable |
|---|---|
| **M0: Setup** | Repo, PRD, README, environment and API keys. |
| **M1: Search core** | Connectors for arXiv, Semantic Scholar, PubMed and OpenAlex returning a common schema. |
| **M2: Semantic layer** | Embeddings + vector DB + cross-domain query expansion. |
| **M3: LLM features** | Summaries, RAG answers with citations, terminology translation. |
| **M4: Core pages** | React app shell with routing; Search, Results and Paper details pages. |
| **M5: Metrics and reviews** | Citation metrics, citations-per-year chart, interdisciplinary reach, human and AI reviews. |
| **M6: Insights and export** | Insights page and citation export. |
| **M7: Stretch pages** | Analytics dashboard, citation network, Compare, Library, Research assistant (in that order, as time allows). |
| **M8: Demo** | Demo questions, evaluation numbers, pitch slides. |

## 13. Risks and mitigations

| Risk | Mitigation |
|---|---|
| LLM invents papers or claims | Strict RAG: answer only from retrieved records, show sources, validate IDs. |
| Source API limits or missing keys (e.g. IEEE) | Start with free APIs (arXiv, Semantic Scholar, PubMed, OpenAlex); cache results; add IEEE if a key is available. |
| Citation counts differ between sources | Show which source each number comes from; prefer one source per metric; never mix counts silently. |
| Citations by year only cover recent years (OpenAlex keeps the last ten) | Label the chart's time range; use the total count for older citations. |
| Few human reviews at demo time | The AI review is always available; add peer reviews where they exist; seed a few example human reviews clearly marked as demo data. |
| Too many pages for the deadline | Build Must pages first (Search, Results, Paper details); treat other pages as stretch goals. |
| Tight hackathon deadline | Narrow MVP scope, use Claude Code to speed up development, cut "Could" features first. |
| Poor cross-domain matching | Combine LLM synonym expansion with embedding search; tune on the evaluation set. |
| Paywalled full text | Work from abstracts and open-access text only. |

## 14. Open questions

1. ~~Which LLM provider will we use for the demo?~~ Decided 2026-12-19: Claude (Claude Opus 5.5 via the Anthropic API).
2. Will we get IEEE Xplore API access in time, or demo without it?
3. Which 3 to 5 demo questions best show the cross-disciplinary value to the judges?
4. Which stretch pages matter most for the demo: Analytics dashboard, Citation network, Compare, Library or Research assistant?

## 15. Prior work and inspiration

The starting point is an open-source, MIT-licensed "AI Research Agent" prototype (a short Python ReAct agent using Groq and DuckDuckGo search) kept in our working folder. QuillVerge goes beyond it by searching scholarly databases instead of general web search, adding a vector database for cross-domain semantic matching, focusing on interdisciplinary insights, adding citation metrics, reviews and visual analytics, and providing a multi-page web app with proper citations.
