"""Pydantic Schema校验护栏机制"""

from pydantic import BaseModel, Field, field_validator
from typing import Literal


class TopologyValidator(BaseModel):
    """拓扑数据校验"""
    layers: list[dict] = Field(default_factory=list, min_length=0)
    data_flow: list[str] = Field(default_factory=list)

    @field_validator("layers")
    @classmethod
    def validate_layers(cls, v):
        for layer in v:
            if "name" not in layer:
                raise ValueError("每个层级必须包含name字段")
        return v


class CodeAnalysisValidator(BaseModel):
    """代码分析结果校验"""
    modules: list[dict] = Field(default_factory=list)
    key_algorithms: list[dict] = Field(default_factory=list)

    @field_validator("modules")
    @classmethod
    def validate_modules(cls, v):
        for mod in v:
            if "name" not in mod:
                raise ValueError("每个模块必须包含name字段")
        return v


class ReviewAnnotationValidator(BaseModel):
    """审查批注校验"""
    type: Literal["High Risk", "Medium Risk", "Low Risk", "Suggestion"]
    dimension: str = Field(min_length=1)
    content_snippet: str = Field(min_length=1)
    violation: str = Field(min_length=1)
    legal_reference: str = Field(min_length=1)
    suggestion: str = Field(min_length=1)
    start_index: int = Field(ge=0)
    end_index: int = Field(ge=0)

    @field_validator("end_index")
    @classmethod
    def validate_indices(cls, v, info):
        start = info.data.get("start_index", 0)
        if v <= start:
            raise ValueError("end_index必须大于start_index")
        return v


class DraftContentValidator(BaseModel):
    """草稿内容校验"""
    content: str = Field(min_length=10, max_length=50000)

    @field_validator("content")
    @classmethod
    def validate_content(cls, v):
        if len(v.strip()) < 10:
            raise ValueError("草稿内容不能为空或太短")
        return v
