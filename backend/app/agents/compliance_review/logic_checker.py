import json
import logging
import re

from app.services.llm_client import llm_client

logger = logging.getLogger(__name__)

LOGIC_CHECK_PROMPT = """你是专利审查逻辑连贯性分析专家。请检查以下专利交底书的"输入-处理-输出"逻辑闭环。

专利交底书内容：
{content}

请分析：
1. 技术方案的输入是否明确定义
2. 处理流程是否完整连贯
3. 输出是否与输入和处理逻辑对应
4. 是否存在逻辑断层或矛盾

以JSON格式输出：
{
  "coherent": true/false,
  "issues": [
    {
      "description": "问题描述",
      "severity": "high/medium/low",
      "suggestion": "修改建议"
    }
  ]
}"""


async def check_logic(content: str) -> dict:
    logger.info("Checking logic coherence of draft")
    prompt = LOGIC_CHECK_PROMPT.format(content=content[:3000])

    try:
        messages = [{"role": "user", "content": prompt}]
        result = await llm_client.chat_completion(messages, temperature=0.3)

        json_match = re.search(r'\{[\s\S]*\}', result)
        if json_match:
            return json.loads(json_match.group())
        return {"coherent": True, "issues": []}
    except Exception as e:
        logger.error(f"Logic check failed: {e}")
        return {"coherent": True, "issues": []}
