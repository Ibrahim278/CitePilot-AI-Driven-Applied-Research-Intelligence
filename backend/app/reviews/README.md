# reviews

Human reviews and the AI review, kept apart (CLAUDE.md rule 3).

- Human reviews: `GET/POST /papers/{id}/reviews`, stored in SQLite (`app/db/store.py`). 1 to 5 stars, text, optional name. Only papers that a source can return can be reviewed.
- AI review: `GET /papers/{id}/ai-review` (`ai_review.py`). Strengths, weaknesses, limitations and an evidence rating (strong, moderate, weak, unclear) from the abstract only, cached in SQLite and labelled AI-generated.
- Published reviews by others (F18, `public.py`): journal peer reviews, decision letters and author responses that Crossref links to the paper (`has-review`), and Sciety preprint evaluations through Europe PMC. Only links and metadata; the text stays on the publisher's site. Cached in SQLite for a day. OpenReview is left out: its API asks guests to pass a browser challenge.
