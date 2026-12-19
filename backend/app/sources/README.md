# sources

One connector per source, each returning the common `Paper` schema (wrapped in a `SearchHit` with that source's `PaperMetrics`, if it has any). Official APIs only, with a per-process rate limiter.

| File | Source | Notes |
|---|---|---|
| `openalex.py` | OpenAlex | No key. Set `OPENALEX_EMAIL` to join the polite pool. Gives citations per year. |
| `semantic_scholar.py` | Semantic Scholar | Works without a key (about 1 request per second, shared). Set `SEMANTIC_SCHOLAR_API_KEY` when it arrives. |
| `arxiv.py` | arXiv | Atom XML, one call every 3 seconds. No citation counts. |
| `pubmed.py` | PubMed (NCBI E-utilities) | `esearch` then `efetch`. Set `NCBI_API_KEY` for 10 requests per second instead of 3. |
| `disciplines.py` | | Tags Mechanical, Civil, Electrical, Health Care from source field labels plus keyword rules. |
| `aggregate.py` | | Runs the connectors in parallel, merges duplicates (DOI, arXiv ID, PubMed ID, then title), ranks with reciprocal rank fusion, filters and sorts, and caches results for an hour. A failing source is reported in `sources` and does not break the search. |

Planned: `ieee.py`, `openreview.py` (stretch).
