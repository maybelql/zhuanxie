from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Literal


class Annotation(BaseModel):
    type: Literal["High Risk", "Medium Risk", "Low Risk", "Suggestion"]
    dimension: str
    content_snippet: str
    violation: str
    legal_reference: str
    matched_case: str | None = None
    suggestion: str
    start_index: int
    end_index: int


class ReviewRequest(BaseModel):
    draft_id: str
    mode: Literal["realtime", "batch", "incremental"] = "batch"
    dimensions: list[Literal["A", "B", "C", "D", "E"]] | None = None


class BatchReviewRequest(BaseModel):
    draft_ids: list[str]
    mode: Literal["batch"] = "batch"
    dimensions: list[Literal["A", "B", "C", "D", "E"]] | None = None


class BatchReviewResult(BaseModel):
    results: list[dict]
    total: int
    completed: int
    failed: int


class ReviewResult(BaseModel):
    review_id: str
    compliance_score: int
    previous_score: int | None = None
    annotations: list[Annotation]
    trend_data: dict | None = None


class ReviewLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    draft_version: int
    score_before: int
    score_after: int
    annotations: list[dict] | None = None
    model_used: str
    latency_ms: int
    created_at: datetime


class ReviewReport(BaseModel):
    project_title: str
    draft_version: int
    compliance_score: int
    previous_score: int | None = None
    annotations: list[Annotation]
    trend_data: dict | None = None
    generated_at: datetime
