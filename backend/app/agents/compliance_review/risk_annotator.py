import json
import logging
import re

from app.services.llm_client import llm_client

logger = logging.getLogger(__name__)

RISK_ANNOTATION_PROMPT = """你是专利合规风险标注专家。请对以下专利交底书进行多维度合规审查，标注风险位置并给出修改建议。

审查维度：
- 维度A（数据合规）：训练数据来源合法性、采集授权合规性、清洗方式及脱敏算法说明
- 维度B（黑盒披露）：模型结构、核心算法逻辑、输入输出参数定义、训练过程充分公开
- 维度C（创造性/进步性）：技术效果是否有实验数据支撑、算法特征是否对技术方案作出创造性贡献
- 维度D（发明人合规）：发明人信息填写合规（不得填写AI名称）
- 维度E（权利要求）：权利要求书质量（独立项/从属项清晰、保护范围适当）

专利交底书内容：
{content}

RAG检索到的相关法规：
{rag_results}

逻辑连贯性检查结果：
{logic_check}

请严格按照以下JSON格式输出审查结果：
{{
  "compliance_score": 0-100的合规得分,
  "annotations": [
    {{
      "type": "High Risk" 或 "Medium Risk" 或 "Low Risk" 或 "Suggestion",
      "dimension": "数据合规/黑盒披露/创造性/发明人合规/权利要求",
      "content_snippet": "原文中需要修改的文字片段",
      "violation": "违规说明",
      "legal_reference": "相关法条引用",
      "matched_case": "相似被驳回案例（可选，无则为null）",
      "suggestion": "修改建议",
      "start_index": 原文中的起始字符位置,
      "end_index": 原文中的结束字符位置
    }}
  ]
}}

注意：start_index和end_index必须是原文中的精确字符位置。"""


async def annotate_risks(
    draft_content: str,
    rag_results: list[dict],
    logic_check: dict,
    dimensions: list[str] | None = None,
) -> dict:
    logger.info("Annotating compliance risks with LLM")

    dimension_map = {
        "A": "数据合规",
        "B": "黑盒披露",
        "C": "创造性/进步性",
        "D": "发明人合规",
        "E": "权利要求",
    }

    prompt = RISK_ANNOTATION_PROMPT.format(
        content=draft_content,
        rag_results=json.dumps(rag_results, ensure_ascii=False, indent=2) if rag_results else "暂无检索结果",
        logic_check=json.dumps(logic_check, ensure_ascii=False, indent=2),
    )

    try:
        messages = [{"role": "user", "content": prompt}]
        result = await llm_client.chat_completion(messages, temperature=0.3, max_tokens=8192)

        json_match = re.search(r'\{[\s\S]*\}', result)
        if json_match:
            annotation_result = json.loads(json_match.group())
        else:
            annotation_result = {"compliance_score": 50, "annotations": []}

        if "compliance_score" not in annotation_result:
            annotation_result["compliance_score"] = 50
        if "annotations" not in annotation_result:
            annotation_result["annotations"] = []

        if dimensions:
            allowed = {dimension_map.get(d, "") for d in dimensions}
            annotation_result["annotations"] = [
                a for a in annotation_result["annotations"]
                if a.get("dimension", "") in allowed
            ]

        return annotation_result
    except json.JSONDecodeError:
        logger.warning("Risk annotation returned non-JSON, using fallback")
        return {"compliance_score": 50, "annotations": []}
    except Exception as e:
        logger.error(f"Risk annotation failed: {e}")
        return {"compliance_score": 50, "annotations": []}
