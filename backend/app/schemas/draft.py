from pydantic import BaseModel, ConfigDict
from datetime import datetime


class DraftCreate(BaseModel):
    content: str


class DraftUpdate(BaseModel):
    content: str


class DraftRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    content: str
    version: int
    compliance_score: int | None = None
    annotations: list[dict] | None = None
    created_at: datetime


class DraftDiff(BaseModel):
    version_a: int
    version_b: int
    diff_html: str
    additions: int
    deletions: int
