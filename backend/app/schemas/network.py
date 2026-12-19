"""Schemas for the citation network map (F20)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class NetworkRequest(BaseModel):
    paper_ids: list[str] = Field(min_length=2, max_length=60)


class NetworkLink(BaseModel):
    source: str = Field(description="Paper id. For `cites`, the citing paper.")
    target: str = Field(description="Paper id. For `cites`, the cited paper.")
    kind: Literal["cites", "shared_refs"]
    weight: int = Field(default=1, description="For `shared_refs`, how many references the two share.")


class Network(BaseModel):
    """Links among the given papers, from OpenAlex reference lists."""

    links: list[NetworkLink]
    resolved: list[str] = Field(description="Paper ids that OpenAlex knew, so links could be checked.")
    source: Literal["openalex"] = "openalex"
    fetched_at: datetime
