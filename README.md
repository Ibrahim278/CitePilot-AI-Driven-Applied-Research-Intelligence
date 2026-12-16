# QuillVerge: AI-driven applied research intelligence

> **Where research fields converge.** One research assistant that breaks down the walls between engineering and health disciplines.

[![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg?logo=python&logoColor=white)](https://www.python.org/)
[![Status](https://img.shields.io/badge/status-hackathon%20MVP-orange)](#roadmap)
[![Built with Claude Code](https://img.shields.io/badge/built%20with-Claude%20Code-8A2BE2)](https://claude.com/claude-code)

Built for the **Pak Angels Hackathon**. See the full [Product Requirements Document](PRD.md).

---

## The problem

Many important breakthroughs happen where fields meet: biomedical devices (Health Care + Electrical), smart infrastructure (Civil + Electrical), or prosthetics and robotics (Mechanical + Health Care). But research is split up by discipline. Each field has its own journals, databases and vocabulary, so it is hard for researchers to find useful work outside their own area. The same idea can even have different names, such as "fatigue failure" in Mechanical and "material degradation" in Civil, so ordinary keyword search misses it. The result is duplicated work and slower innovation.

## Proposed solution

QuillVerge is an AI-powered research assistant that works across **Mechanical, Civil, Electrical and Health Care**. You ask a research question in plain language. QuillVerge searches several sources at once (such as IEEE Xplore, PubMed, arXiv and Semantic Scholar), finds relevant studies from different disciplines, and explains them in a common language.

### Key features

- **Cross-domain search**: finds related work across fields even when they use different terms for the same idea.
- **Terminology translation**: explains technical terms from one field so researchers from another field can understand them.
- **Automatic summaries**: gives each paper's objective, method, results and limitations.
- **Interdisciplinary insight discovery**: shows how methods or results from one field could solve problems in another, and points out unexplored research gaps.
- **Source-backed answers**: uses Retrieval-Augmented Generation (RAG), so every answer cites real sources.
- **Citation generation**: exports references in IEEE, APA, Vancouver and other formats.

### Who it is for

Students, engineers, healthcare professionals and researchers who want to find new ideas, avoid duplicate work and speed up innovation across fields.

## How it works

```mermaid
flowchart LR
    Q([Plain-language question]) --> P[LLM query planner<br/>expands terms per field]
    P --> S[Parallel search<br/>arXiv · Semantic Scholar · PubMed · IEEE]
    S --> V[(Vector DB<br/>semantic matching)]
    V --> L[LLM + RAG<br/>summaries · term translation · insights]
    L --> UI[Web UI<br/>results by discipline + citations]
```

## Tech stack

| Layer | Technology |
|---|---|
| Language | **Python 3.10+** |
| AI model | **Large Language Model** via API (provider kept swappable) |
| Retrieval | **Vector database** (ChromaDB to start) with text embeddings for semantic search across fields |
| Backend | FastAPI |
| Front end | **Web-based UI** (Streamlit for the MVP) |
| Data sources | arXiv, Semantic Scholar, PubMed, IEEE Xplore APIs |

The exact choices are tracked in the [PRD](PRD.md#9-tech-stack) and may change as we build.

## Built with Claude Code

This project is being built for the **Pak Angels Hackathon**, which has a tight deadline. To move fast, we are using [Claude Code](https://claude.com/claude-code), Anthropic's agentic coding tool, to help with planning, writing code, documentation and testing. All AI-assisted work is reviewed by the team before it is merged.

## Evaluation

We will measure QuillVerge on:

- **Search relevance**: are the returned papers actually useful for the question?
- **Summary accuracy**: do summaries match the source papers?
- **Cross-field connections**: how well does it link work between disciplines?
- **Research time saved**: how much faster is it than searching manually?

Targets are in the [PRD](PRD.md#10-evaluation-and-success-metrics).

## Getting started

> The code is not written yet. These are the planned setup steps.

```bash
git clone https://github.com/Ibrahim278/QuillVerge-AI-Driven-Applied-Research-Intelligence.git
cd QuillVerge-AI-Driven-Applied-Research-Intelligence
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then add your API keys
streamlit run app.py
```

Planned environment variables:

```env
LLM_API_KEY=your_llm_api_key
SEMANTIC_SCHOLAR_API_KEY=optional
IEEE_XPLORE_API_KEY=optional
NCBI_API_KEY=optional   # PubMed
```

## Planned project structure

```text
QuillVerge/
├── app.py                 # Streamlit web UI
├── quillverge/
│   ├── agent.py           # Query planner and reasoning loop
│   ├── llm.py             # LLM provider wrapper
│   ├── sources/           # arXiv, Semantic Scholar, PubMed, IEEE connectors
│   ├── retrieval.py       # Embeddings and vector DB
│   ├── insights.py        # Cross-field insight discovery
│   └── citations.py       # IEEE / APA / Vancouver formatting
├── eval/                  # Evaluation questions and scripts
├── tests/
├── PRD.md
└── README.md
```

## Roadmap

- [x] Project setup, PRD and README
- [ ] Search connectors (arXiv, Semantic Scholar, PubMed)
- [ ] Vector DB and cross-domain semantic search
- [ ] Summaries and RAG answers with citations
- [ ] Terminology translation and insight discovery
- [ ] Citation export (IEEE, APA, Vancouver)
- [ ] Web UI and demo
- [ ] Evaluation results

## Acknowledgements

The initial idea builds on an open-source, MIT-licensed "AI Research Agent" prototype by Vaibhav Bhoyate ([vaibhavv-labs/AI-Research-Agent](https://github.com/vaibhavv-labs/AI-Research-Agent)), a small Python ReAct agent using Groq and web search.

## Team

- **Ibrahim** ([@Ibrahim278](https://github.com/Ibrahim278))

## License

To be decided by the team.
