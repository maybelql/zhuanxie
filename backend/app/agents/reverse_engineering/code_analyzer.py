import json
import logging
import re
import hashlib

from app.services.llm_client import llm_client
from app.services.semantic_cache import get_code_cache, set_code_cache

logger = logging.getLogger(__name__)

CODE_ANALYSIS_PROMPT = """你是一位资深的AI算法工程师，请分析以下代码，提取核心算法逻辑和关键模块。

请严格按照以下JSON格式输出，不要包含任何其他文字：
{
  "modules": [
    {
      "name": "模块名称",
      "description": "模块功能描述",
      "key_functions": ["关键函数1", "关键函数2"]
    }
  ],
  "key_algorithms": [
    {
      "name": "算法名称",
      "description": "算法描述",
      "innovation": "创新点"
    }
  ]
}

代码内容：
```{language}
{code}
```"""


async def analyze_code(code_content: str, language: str = "python") -> dict:
    logger.info("Analyzing code content with LLM")

    # 语义缓存检查
    code_hash = hashlib.sha256(code_content.encode()).hexdigest()
    cached = get_code_cache(code_hash)
    if cached:
        logger.info("Code cache hit, returning cached result")
        return cached

    prompt = CODE_ANALYSIS_PROMPT.format(language=language, code=code_content)

    try:
        messages = [{"role": "user", "content": prompt}]
        result = await llm_client.chat_completion(messages, temperature=0.3)

        json_match = re.search(r'\{[\s\S]*\}', result)
        if json_match:
            analysis = json.loads(json_match.group())
        else:
            analysis = {"modules": [], "key_algorithms": []}

        if "modules" not in analysis:
            analysis["modules"] = []
        if "key_algorithms" not in analysis:
            analysis["key_algorithms"] = []

        # 写入语义缓存
        set_code_cache(code_hash, analysis)
        return analysis
    except json.JSONDecodeError:
        logger.warning("Code analysis returned non-JSON, using fallback")
        return {"modules": [], "key_algorithms": []}
    except Exception as e:
        logger.error(f"Code analysis failed: {e}")
        return {"modules": [], "key_algorithms": []}
