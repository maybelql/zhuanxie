from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
import json
import os

from app.models import User
from app.core.security import get_current_active_user
from app.config import settings

router = APIRouter(prefix="/settings", tags=["合规设置"])

SETTINGS_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "user_settings.json")

REVIEW_DIMENSIONS = [
    {
        "key": "A",
        "label": "数据合规",
        "description": "训练数据来源合法性、采集授权合规性、清洗方式及脱敏算法说明",
        "policy_reference": "《指南》AI专章·伦理审查",
        "enabled": True,
    },
    {
        "key": "B",
        "label": "黑盒披露",
        "description": "模型结构、核心算法逻辑、输入输出参数定义、训练过程充分公开",
        "policy_reference": "《指南》AI专章·说明书撰写要求",
        "enabled": True,
    },
    {
        "key": "C",
        "label": "创造性/进步性",
        "description": "技术效果是否有实验数据支撑、算法特征是否对技术方案作出创造性贡献",
        "policy_reference": "《指南》AI专章·创造性判断规则",
        "enabled": True,
    },
    {
        "key": "D",
        "label": "发明人合规",
        "description": "发明人信息填写合规（不得填写AI名称）",
        "policy_reference": "《指南》第一部分第一章",
        "enabled": True,
    },
    {
        "key": "E",
        "label": "权利要求",
        "description": "权利要求书质量（独立项/从属项清晰、保护范围适当）",
        "policy_reference": "《专利法》第26条",
        "enabled": True,
    },
]


class ModelConfig(BaseModel):
    vision_model: str
    text_model: str
    base_url: str
    api_key: str = ""


class ReviewModeConfig(BaseModel):
    default_mode: str = "batch"
    auto_review_on_save: bool = False
    review_timeout_seconds: int = 120


def _load_user_settings() -> dict:
    if os.path.exists(SETTINGS_FILE):
        try:
            with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return {}


def _save_user_settings(data: dict):
    existing = _load_user_settings()
    existing.update(data)
    with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
        json.dump(existing, f, ensure_ascii=False, indent=2)


@router.get("/dimensions")
async def get_review_dimensions(
    current_user: User = Depends(get_current_active_user),
):
    user_settings = _load_user_settings()
    dims = user_settings.get("dimensions", REVIEW_DIMENSIONS)
    return {"dimensions": dims}


@router.put("/dimensions")
async def update_review_dimensions(
    body: dict,
    current_user: User = Depends(get_current_active_user),
):
    _save_user_settings({"dimensions": body.get("dimensions", REVIEW_DIMENSIONS)})
    return {"message": "审查维度配置已更新", "dimensions": body.get("dimensions", REVIEW_DIMENSIONS)}


@router.get("/models")
async def get_model_config(
    current_user: User = Depends(get_current_active_user),
):
    user_settings = _load_user_settings()
    models = user_settings.get("models", {})
    return ModelConfig(
        vision_model=models.get("vision_model", settings.VISION_MODEL),
        text_model=models.get("text_model", settings.TEXT_MODEL),
        base_url=models.get("base_url", settings.SILICONFLOW_BASE_URL),
        api_key=models.get("api_key", settings.SILICONFLOW_API_KEY),
    )


@router.put("/models")
async def update_model_config(
    body: ModelConfig,
    current_user: User = Depends(get_current_active_user),
):
    _save_user_settings({
        "models": {
            "vision_model": body.vision_model,
            "text_model": body.text_model,
            "base_url": body.base_url,
            "api_key": body.api_key,
        }
    })
    return {"message": "AI模型配置已更新", **body.model_dump()}


@router.get("/review-mode")
async def get_review_mode(
    current_user: User = Depends(get_current_active_user),
):
    user_settings = _load_user_settings()
    mode = user_settings.get("review_mode", {})
    return ReviewModeConfig(
        default_mode=mode.get("default_mode", "batch"),
        auto_review_on_save=mode.get("auto_review_on_save", False),
        review_timeout_seconds=mode.get("review_timeout_seconds", 120),
    )


@router.put("/review-mode")
async def update_review_mode(
    body: ReviewModeConfig,
    current_user: User = Depends(get_current_active_user),
):
    _save_user_settings({
        "review_mode": {
            "default_mode": body.default_mode,
            "auto_review_on_save": body.auto_review_on_save,
            "review_timeout_seconds": body.review_timeout_seconds,
        }
    })
    return {"message": "审查模式设置已更新", **body.model_dump()}


@router.get("/cache-stats")
async def get_cache_stats(
    current_user: User = Depends(get_current_active_user),
):
    from app.services.semantic_cache import get_cache_stats
    return get_cache_stats()


@router.post("/cache/clear")
async def clear_cache(
    current_user: User = Depends(get_current_active_user),
):
    from app.services.semantic_cache import clear_cache
    clear_cache()
    return {"message": "语义缓存已清除"}
