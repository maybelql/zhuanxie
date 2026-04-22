import logging

from app.agents.compliance_review.rag_retriever import retrieve_guidelines
from app.agents.compliance_review.logic_checker import check_logic
from app.agents.compliance_review.risk_annotator import annotate_risks

logger = logging.getLogger(__name__)


async def run_compliance_review(
    draft_content: str,
    dimensions: list[str] | None = None,
) -> dict:
    logger.info("Running compliance review workflow")

    rag_results = await retrieve_guidelines(draft_content)
    logger.info(f"RAG retrieved {len(rag_results)} guideline entries")

    logic_result = await check_logic(draft_content)
    logger.info(f"Logic check result: coherent={logic_result.get('coherent', True)}")

    risk_result = await annotate_risks(
        draft_content=draft_content,
        rag_results=rag_results,
        logic_check=logic_result,
        dimensions=dimensions,
    )
    logger.info(f"Risk annotation complete: score={risk_result.get('compliance_score', 0)}, annotations={len(risk_result.get('annotations', []))}")

    return risk_result
