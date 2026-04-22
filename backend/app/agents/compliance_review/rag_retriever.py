import json
import logging
import re

from app.services.llm_client import llm_client

logger = logging.getLogger(__name__)

RAG_RETRIEVAL_PROMPT = """你是专利审查法规检索专家。请根据以下专利交底书内容，检索并返回与《涉及人工智能技术的专利申请审查规则》相关的法规要点。

重点关注：
1. 算法特征与技术特征的结合要求
2. 训练数据公开程度要求
3. 黑盒披露要求
4. 创造性判断规则
5. 数据采集合规要求

专利交底书内容：
{content}

请返回相关的法规要点，每条包含：法规名称、条款内容、适用场景。以JSON数组格式输出。"""


async def retrieve_guidelines(content: str, top_k: int = 5) -> list[dict]:
    logger.info("RAG retrieving guidelines for draft content")
    prompt = RAG_RETRIEVAL_PROMPT.format(content=content[:3000])

    try:
        messages = [{"role": "user", "content": prompt}]
        result = await llm_client.chat_completion(messages, temperature=0.3)

        json_match = re.search(r'\[[\s\S]*\]', result)
        if json_match:
            guidelines = json.loads(json_match.group())
            return guidelines[:top_k] if isinstance(guidelines, list) else []
        return []
    except Exception as e:
        logger.error(f"RAG retrieval failed: {e}")
        return []
