import json
import logging
import re
from typing import AsyncIterator

from app.services.llm_client import llm_client

logger = logging.getLogger(__name__)

DRAFT_GENERATION_PROMPT = """你是一位资深的专利代理师，请根据以下信息生成一份完整的专利交底书草稿。

## 架构拓扑数据
{topology_data}

## 代码分析结果
{code_analysis}

## 推断的技术效果
{tech_effects}

请按照以下结构生成专利交底书：

# 专利交底书

## 一、发明名称
（请根据技术方案拟定一个准确的发明名称）

## 二、背景技术
（描述现有技术的状况和存在的问题）

## 三、发明目的
（说明本发明要解决的技术问题）

## 四、技术方案
（详细描述本发明的技术方案，包括架构设计、算法流程、关键模块等）

## 五、具体实施方式
（结合附图和代码，详细描述实施例）

## 六、有益效果
（说明本发明相对于现有技术的有益效果）

请确保内容详实、技术描述准确，符合专利交底书的撰写规范。"""

TECH_EFFECT_PROMPT = """基于以下架构特征和代码关键模块，推断可能的技术效果。

架构拓扑数据：
{topology_data}

代码分析结果：
{code_analysis}

请列出3-5条可能的技术效果，每条用一句话描述，以JSON数组格式输出：
["效果1", "效果2", "效果3"]"""


async def infer_tech_effects(topology_data: dict, code_analysis: dict) -> list[str]:
    logger.info("Inferring technical effects")
    prompt = TECH_EFFECT_PROMPT.format(
        topology_data=json.dumps(topology_data, ensure_ascii=False, indent=2),
        code_analysis=json.dumps(code_analysis, ensure_ascii=False, indent=2),
    )
    try:
        messages = [{"role": "user", "content": prompt}]
        result = await llm_client.chat_completion(messages, temperature=0.5)
        json_match = re.search(r'\[[\s\S]*\]', result)
        if json_match:
            effects = json.loads(json_match.group())
            return effects if isinstance(effects, list) else []
        return []
    except Exception as e:
        logger.error(f"Tech effect inference failed: {e}")
        return []


async def generate_draft_stream(
    topology_data: dict,
    code_analysis: dict,
    tech_effects: list[str],
) -> AsyncIterator[str]:
    logger.info("Generating patent disclosure draft (streaming)")
    prompt = DRAFT_GENERATION_PROMPT.format(
        topology_data=json.dumps(topology_data, ensure_ascii=False, indent=2),
        code_analysis=json.dumps(code_analysis, ensure_ascii=False, indent=2),
        tech_effects="\n".join(f"- {e}" for e in tech_effects) if tech_effects else "暂无推断结果",
    )
    messages = [{"role": "user", "content": prompt}]
    async for chunk in llm_client.chat_completion_stream(messages, temperature=0.7, max_tokens=8192):
        yield chunk


async def generate_draft(
    topology_data: dict,
    code_analysis: dict,
    tech_effects: list[str],
) -> str:
    logger.info("Generating patent disclosure draft")
    prompt = DRAFT_GENERATION_PROMPT.format(
        topology_data=json.dumps(topology_data, ensure_ascii=False, indent=2),
        code_analysis=json.dumps(code_analysis, ensure_ascii=False, indent=2),
        tech_effects="\n".join(f"- {e}" for e in tech_effects) if tech_effects else "暂无推断结果",
    )
    messages = [{"role": "user", "content": prompt}]
    return await llm_client.chat_completion(messages, temperature=0.7, max_tokens=8192)
