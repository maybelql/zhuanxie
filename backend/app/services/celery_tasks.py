import asyncio
import logging
from celery import shared_task

from app.services.celery_app import celery_app
from app.agents.compliance_review.agent import run_compliance_review
from app.agents.reverse_engineering.agent import (
    run_vision_parse,
    run_code_analyze,
    run_tech_effect_infer,
    run_draft_generate,
)

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=1)
def vision_parse_task(self, image_base64: str):
    """异步Vision解析任务"""
    logger.info("Running async vision parse task")
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        result = loop.run_until_complete(run_vision_parse(image_base64))
        loop.close()
        return {"status": "success", "result": result}
    except Exception as exc:
        logger.error(f"Vision parse task failed: {exc}")
        raise self.retry(exc=exc, countdown=10)


@celery_app.task(bind=True, max_retries=1)
def code_analyze_task(self, code_content: str, language: str = "python"):
    """异步代码分析任务"""
    logger.info("Running async code analyze task")
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        result = loop.run_until_complete(run_code_analyze(code_content, language))
        loop.close()
        return {"status": "success", "result": result}
    except Exception as exc:
        logger.error(f"Code analyze task failed: {exc}")
        raise self.retry(exc=exc, countdown=10)


@celery_app.task(bind=True, max_retries=1)
def compliance_review_task(self, draft_content: str, dimensions: list[str] | None = None):
    """异步合规审查任务"""
    logger.info("Running async compliance review task")
    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        result = loop.run_until_complete(run_compliance_review(draft_content, dimensions))
        loop.close()
        return {"status": "success", "result": result}
    except Exception as exc:
        logger.error(f"Compliance review task failed: {exc}")
        raise self.retry(exc=exc, countdown=10)
