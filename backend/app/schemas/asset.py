from pydantic import BaseModel, ConfigDict
from datetime import datetime


class AssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    type: str
    file_name: str
    file_path: str
    extracted_data: dict | None = None
    created_at: datetime
