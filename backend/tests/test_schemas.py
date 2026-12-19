from datetime import datetime, timezone

from app.schemas import Discipline, Paper, PaperMetrics, Source


def test_paper_minimal_and_resolvable_id():
    p = Paper(id="doi:10.1/x", title="T", doi="10.1/x", disciplines=[Discipline.CIVIL])
    assert p.has_resolvable_id
    assert p.model_dump(mode="json")["disciplines"] == ["civil"]
    assert not Paper(id="x", title="T").has_resolvable_id


def test_metrics_carry_source_and_fetch_time():
    m = PaperMetrics(
        paper_id="doi:10.1/x",
        source=Source.OPENALEX,
        fetched_at=datetime(2026, 12, 19, tzinfo=timezone.utc),
        citation_count=12,
        citations_by_year=[{"year": 2025, "count": 7}],
    )
    data = m.model_dump(mode="json")
    assert data["source"] == "openalex"
    assert data["fetched_at"].startswith("2026-12-19")
