# reviews

Human reviews and the AI review, kept apart (CLAUDE.md rule 3).

- Human reviews: `GET/POST /papers/{id}/reviews`, stored in SQLite (`app/db/store.py`). 1 to 5 stars, text, optional name. Only papers that a source can return can be reviewed.
- AI review: `GET /papers/{id}/ai-review` (`ai_review.py`). Strengths, weaknesses, limitations and an evidence rating (strong, moderate, weak, unclear) from the abstract only, cached in SQLite and labelled AI-generated.
- Public peer reviews from OpenReview (F18) are a stretch goal.
