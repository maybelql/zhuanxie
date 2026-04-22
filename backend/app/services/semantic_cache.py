import hashlib
import json
import logging
from typing import Any

logger = logging.getLogger(__name__)

_cache: dict[str, Any] = {}


def _make_key(image_base64: str, prefix: str = "vision") -> str:
    """基于图片内容的哈希生成缓存键"""
    return f"{prefix}:{hashlib.sha256(image_base64.encode()).hexdigest()[:16]}"


def get_vision_cache(image_base64: str) -> dict | None:
    key = _make_key(image_base64, "vision")
    return _cache.get(key)


def set_vision_cache(image_base64: str, result: dict) -> None:
    key = _make_key(image_base64, "vision")
    _cache[key] = result
    logger.info(f"Vision cache set for key {key}")


def get_code_cache(code_hash: str) -> dict | None:
    key = f"code:{code_hash[:16]}"
    return _cache.get(key)


def set_code_cache(code_hash: str, result: dict) -> None:
    key = f"code:{code_hash[:16]}"
    _cache[key] = result
    logger.info(f"Code cache set for key {key}")


def clear_cache() -> None:
    _cache.clear()
    logger.info("Semantic cache cleared")


def get_cache_stats() -> dict:
    return {"total_entries": len(_cache), "keys": list(_cache.keys())}
