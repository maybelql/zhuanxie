import base64
import json
import logging
import re
import hashlib

from app.services.llm_client import llm_client
from app.services.semantic_cache import get_vision_cache, set_vision_cache

logger = logging.getLogger(__name__)

VISION_PROMPT = """作为资深AI架构师，识别该网络结构图中的所有层级、数据流向和激活函数，输出标准JSON格式的拓扑描述。

请严格按照以下JSON格式输出，不要包含任何其他文字：
{
  "layers": [
    {
      "name": "层名称（如Conv2D, Attention, Dense等）",
      "params": {"key": "value"},
      "input": "输入来源层名称",
      "output": "输出目标层名称"
    }
  ],
  "data_flow": ["数据流描述1", "数据流描述2"]
}"""


async def parse_architecture_image(image_bytes: bytes) -> dict:
    logger.info("Parsing architecture image with Vision model")
    image_base64 = base64.b64encode(image_bytes).decode("utf-8")

    # 语义缓存检查
    cached = get_vision_cache(image_base64)
    if cached:
        logger.info("Vision cache hit, returning cached result")
        return cached

    try:
        result = await llm_client.vision_completion(
            image_base64=image_base64,
            prompt=VISION_PROMPT,
        )
        json_match = re.search(r'\{[\s\S]*\}', result)
        if json_match:
            topology = json.loads(json_match.group())
        else:
            topology = {"layers": [], "data_flow": []}

        if "layers" not in topology:
            topology["layers"] = []
        if "data_flow" not in topology:
            topology["data_flow"] = []

        # 写入语义缓存
        set_vision_cache(image_base64, topology)
        return topology
    except json.JSONDecodeError:
        logger.warning("Vision model returned non-JSON, using fallback")
        return {"layers": [], "data_flow": []}
    except Exception as e:
        logger.error(f"Vision parsing failed: {e}")
        return {"layers": [], "data_flow": []}
