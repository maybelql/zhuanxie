import logging
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=1)
def run_batch_review(self, draft_id: str, dimensions: list[str] | None = None):
    logger.info(f"Starting batch review for draft: {draft_id}")
    try:
        pass
    except Exception as exc:
        logger.error(f"Batch review failed: {exc}")
        raise self.retry(exc=exc, countdown=30)


@celery_app.task(bind=True, max_retries=1)
def run_reverse_engineering(self, project_id: str, image_url: str | None = None, code_content: str | None = None):
    logger.info(f"Starting reverse engineering for project: {project_id}")
    try:
        pass
    except Exception as exc:
        logger.error(f"Reverse engineering failed: {exc}")
        raise self.retry(exc=exc, countdown=30)
