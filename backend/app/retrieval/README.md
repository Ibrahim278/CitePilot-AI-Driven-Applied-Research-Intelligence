# retrieval

Semantic layer for cross-domain search (F3).

- `embeddings.py`: local `all-MiniLM-L6-v2` embeddings through fastembed (ONNX, no torch, no API key). Turn off with `SEMANTIC_RERANK=false`.
- `rerank.py`: reranks search results by cosine similarity between the question and each title plus abstract, mixed 70/30 with the source-rank fusion score. Paper vectors are cached in memory.

We keep vectors in memory instead of ChromaDB (ROADMAP cut list, item 5): each search only reranks a few dozen papers, so a vector database adds weight without a benefit yet.
