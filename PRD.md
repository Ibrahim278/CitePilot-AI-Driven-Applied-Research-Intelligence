# Product Requirements Document: QuillVerge AI

**Applied Research Intelligence**

| | |
|---|---|
| **Status** | Draft v0.1 |
| **Owner** | Ibrahim |
| **Event** | Pak Angels Hackathon |
| **Last updated** | 2026-12-16 |

---

## 1. Summary

QuillVerge is an AI-powered research assistant that works across engineering and health disciplines (Mechanical, Civil, Electrical and Health Care). A user asks a research question in plain language. QuillVerge searches several scholarly sources at once, finds relevant work from different fields, explains it in a common language, and points out how ideas from one field could solve problems in another. Every answer is backed by real, cited sources.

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

## 3. Goals and non-goals

### Goals

- G1. Let a user find relevant studies across at least four disciplines from a single plain-language question.
- G2. Match concepts across fields even when they use different terms.
- G3. Explain unfamiliar terms and summarise papers so a non-specialist can understand them.
- G4. Surface interdisciplinary connections and unexplored research gaps.
- G5. Ground every answer in real sources with correct citations (no hallucinated papers).

### Non-goals (for the hackathon MVP)

- Full-text access to paywalled papers (we work with abstracts and open-access text).
- User accounts, billing or multi-tenant deployment.
- Writing original papers or replacing peer review.
- Supporting every discipline; the MVP covers Mechanical, Civil, Electrical and Health Care.

## 4. Target users

| Persona | Need |
|---|---|
| **University student** | Quickly understand a topic and find related work in other fields for a project or thesis. |
| **Practising engineer** | Find proven methods from adjacent disciplines before building something from scratch. |
| **Healthcare professional** | Discover engineering solutions (sensors, devices, materials) relevant to a clinical problem. |
| **Academic researcher** | Spot research gaps and avoid duplicating work done elsewhere. |

## 5. User stories

1. As a student, I type "How can vibration sensors detect early bone fractures?" and get papers from Electrical, Mechanical and Health Care, each summarised in plain language.
2. As a civil engineer, I search "material degradation in bridges" and also see relevant "fatigue failure" studies from Mechanical engineering.
3. As a clinician, I click an unfamiliar term such as "piezoelectric transducer" and get a short explanation aimed at my field.
4. As a researcher, I ask "What methods from robotics could improve prosthetic grip control?" and get a list of transferable methods plus gaps nobody has explored yet.
5. As any user, I export the sources I used as citations in IEEE, APA or Vancouver format.

## 6. Functional requirements

| ID | Feature | Description | Priority |
|---|---|---|---|
| F1 | **Natural-language query** | Accept a research question in plain English through the web UI. | Must |
| F2 | **Multi-source search** | Query several sources in parallel: arXiv, Semantic Scholar, PubMed, and (where API access allows) IEEE Xplore and other engineering databases. | Must |
| F3 | **Cross-domain search** | Expand the query with field-specific synonyms and use semantic (embedding) search so related work is found even when terms differ. | Must |
| F4 | **Discipline tagging** | Label each result with its discipline(s) so users see where it came from. | Must |
| F5 | **Automatic summaries** | For each paper, give objective, method, results and limitations. | Must |
| F6 | **Source-backed answers (RAG)** | Generate the overall answer only from retrieved sources, with inline citations for each claim. | Must |
| F7 | **Terminology translation** | Explain a technical term from one field in the language of another field. | Should |
| F8 | **Interdisciplinary insight discovery** | Show how methods or results from one field could solve problems in another, and highlight unexplored gaps. | Should |
| F9 | **Citation generation** | Export references in IEEE, APA, Vancouver and other common formats. | Should |
| F10 | **Research time saved estimate** | Show a rough estimate of manual search time saved per query (used in evaluation). | Could |
| F11 | **Session history** | Keep the user's recent queries and results during a session. | Could |

## 7. Non-functional requirements

- **Accuracy**: no fabricated papers or citations. Every cited source must link to a real record (DOI, arXiv ID or PubMed ID).
- **Latency**: first results in under 10 seconds for a typical query; full summary in under 30 seconds.
- **Transparency**: users can always see which sources an answer came from.
- **Respect for source terms**: use official APIs and follow their rate limits and terms of use.
- **Security**: API keys live in environment variables and are never committed.
- **Portability**: runs locally with `pip install` for the backend and `npm install` for the frontend, one command each for the demo.

## 8. System overview

```mermaid
flowchart TD
    U([User question]) --> UI[Web UI]
    UI --> QP[Query planner: LLM expands terms per discipline]
    QP --> S1[arXiv]
    QP --> S2[Semantic Scholar]
    QP --> S3[PubMed]
    QP --> S4[IEEE Xplore / others]
    S1 & S2 & S3 & S4 --> N[Normalise + deduplicate + tag discipline]
    N --> E[Embed abstracts]
    E --> V[(Vector DB)]
    V --> R[Semantic retrieval + rerank]
    R --> L[LLM: summarise, translate terms, find cross-field insights]
    L --> C[Citation formatter]
    C --> UI
```

### Components

1. **Web UI**: question box, results grouped by discipline, paper cards with summaries, insights panel, citation export.
2. **Query planner (agent)**: uses an LLM to rewrite the question into discipline-specific search queries and synonyms. Follows a ReAct-style loop (reason, search, observe, decide) similar to the existing prototype in our working folder.
3. **Source connectors**: one small Python module per source, all returning a common `Paper` schema (title, authors, year, abstract, venue, DOI/ID, URL, discipline).
4. **Vector store**: embeddings of abstracts for semantic retrieval across fields.
5. **LLM reasoning layer**: summaries, terminology translation and insight discovery, all constrained to retrieved context.
6. **Citation formatter**: turns `Paper` records into IEEE, APA and Vancouver strings.

## 9. Tech stack

| Layer | Choice (MVP) | Notes |
|---|---|---|
| Languages | Python 3.10+ (backend), JavaScript/TypeScript (frontend) | |
| LLM | Hosted LLM via API (e.g. Claude or Groq-hosted open models) | Behind a thin wrapper so the provider can be swapped. |
| Orchestration | Plain Python agent loop, optionally LangChain or LlamaIndex | Keep it simple for the hackathon. |
| Embeddings | Sentence-transformers or provider embedding API | |
| Vector DB | ChromaDB (local) | FAISS or Qdrant as alternatives. |
| Backend API | FastAPI | |
| Frontend | React (with Vite) | Decided: separate single-page app that calls the backend API. |
| Data sources | arXiv API, Semantic Scholar API, PubMed E-utilities, IEEE Xplore API | IEEE needs an API key. |
| Dev tooling | Claude Code, Git/GitHub | |

## 10. Evaluation and success metrics

The project description asks us to evaluate on these dimensions:

| Metric | How we measure it | MVP target |
|---|---|---|
| **Search relevance** | Precision@10 on a small hand-labelled set of 20 cross-domain questions. | ≥ 0.7 |
| **Summary accuracy** | Manual check that objective/method/results/limitations match the abstract. | ≥ 85% judged correct |
| **Cross-field connections** | Share of queries where results include at least two disciplines and a useful link between them. | ≥ 70% |
| **Citation correctness** | Every citation resolves to a real paper. | 100% |
| **Research time saved** | Compare time to find 5 relevant cross-field papers manually vs. with QuillVerge. | ≥ 50% faster |

## 11. Milestones (hackathon timeline)

| Phase | Deliverable |
|---|---|
| **M0: Setup** | Repo, PRD, README, environment and API keys. |
| **M1: Search core** | Connectors for arXiv, Semantic Scholar and PubMed returning a common schema. |
| **M2: Semantic layer** | Embeddings + vector DB + cross-domain query expansion. |
| **M3: LLM features** | Summaries, RAG answers with citations, terminology translation. |
| **M4: Insights + citations** | Interdisciplinary insight panel and citation export. |
| **M5: UI + demo** | React UI, demo questions, evaluation numbers, pitch slides. |

## 12. Risks and mitigations

| Risk | Mitigation |
|---|---|
| LLM invents papers or claims | Strict RAG: answer only from retrieved records, show sources, validate IDs. |
| Source API limits or missing keys (e.g. IEEE) | Start with free APIs (arXiv, Semantic Scholar, PubMed); cache results; add IEEE if a key is available. |
| Tight hackathon deadline | Narrow MVP scope, use Claude Code to speed up development, cut "Could" features first. |
| Poor cross-domain matching | Combine LLM synonym expansion with embedding search; tune on the evaluation set. |
| Paywalled full text | Work from abstracts and open-access text only. |

## 13. Open questions

1. Which LLM provider will we use for the demo, given cost and API key availability?
2. Will we get IEEE Xplore API access in time, or demo without it?
3. Which 3 to 5 demo questions best show the cross-disciplinary value to the judges?

## 14. Prior work and inspiration

The starting point is an open-source, MIT-licensed "AI Research Agent" prototype (a short Python ReAct agent using Groq and DuckDuckGo search) kept in our working folder. QuillVerge goes beyond it by searching scholarly databases instead of general web search, adding a vector database for cross-domain semantic matching, focusing on interdisciplinary insights, and providing a web UI and proper citations.
