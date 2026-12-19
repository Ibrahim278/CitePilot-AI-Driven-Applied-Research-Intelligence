"""The common `Paper` and `PaperMetrics` schemas.

Every source connector returns `Paper`. Frontend types in
`frontend/src/types/paper.ts` mirror these models; keep them in sync.
"""

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field


class Discipline(str, Enum):
    MECHANICAL = "mechanical"
    CIVIL = "civil"
    ELECTRICAL = "electrical"
    HEALTH_CARE = "health_care"
    OTHER = "other"


class Source(str, Enum):
    OPENALEX = "openalex"
    SEMANTIC_SCHOLAR = "semantic_scholar"
    ARXIV = "arxiv"
    PUBMED = "pubmed"
    IEEE_XPLORE = "ieee_xplore"
    OPENREVIEW = "openreview"


class Author(BaseModel):
    name: str
    affiliation: str | None = None


class Paper(BaseModel):
    """One research paper, as returned by any source connector."""

    id: str = Field(description="Stable QuillVerge id, e.g. 'doi:10.1000/xyz'.")
    title: str
    authors: list[Author] = Field(default_factory=list)
    year: int | None = None
    venue: str | None = None
    abstract: str | None = None
    url: str | None = None
    doi: str | None = None
    arxiv_id: str | None = None
    pubmed_id: str | None = None
    disciplines: list[Discipline] = Field(default_factory=list)
    open_access: bool | None = None
    sources: list[Source] = Field(
        default_factory=list, description="Sources this record was found in."
    )

    @property
    def has_resolvable_id(self) -> bool:
        """CLAUDE.md rule 1: a citable paper needs a DOI, arXiv ID or PubMed ID."""
        return bool(self.doi or self.arxiv_id or self.pubmed_id)


class YearCount(BaseModel):
    year: int
    count: int


class DisciplineCount(BaseModel):
    discipline: Discipline
    count: int


class PaperMetrics(BaseModel):
    """Citation metrics for one paper, always from one named source."""

    paper_id: str
    source: Source = Field(description="Where these numbers came from.")
    fetched_at: datetime = Field(description="When they were fetched (UTC).")
    citation_count: int | None = None
    influential_citation_count: int | None = None
    reference_count: int | None = None
    citations_by_year: list[YearCount] = Field(default_factory=list)
    normalized_impact: float | None = None
    citing_disciplines: list[DisciplineCount] = Field(default_factory=list)
