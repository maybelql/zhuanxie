import time
import uuid
import json
import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models import User, Draft, Project, ReviewLog
from app.schemas import ReviewRequest, ReviewResult, ReviewLogRead, Annotation, BatchReviewRequest, BatchReviewResult
from app.core.security import get_current_active_user
from app.agents.compliance_review.agent import run_compliance_review
from app.services.pdf_exporter import generate_review_pdf

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/reviews", tags=["合规审查"])


@router.post("/", response_model=ReviewResult)
async def submit_review(
    data: ReviewRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    start_time = time.time()

    result = await db.execute(select(Draft).where(Draft.id == data.draft_id))
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(status_code=404, detail="草稿不存在")

    project_result = await db.execute(
        select(Project).where(Project.id == draft.project_id, Project.user_id == current_user.id)
    )
    if not project_result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="无权访问该项目")

    previous_score = draft.compliance_score or 0

    review_result = await run_compliance_review(
        draft_content=draft.content,
        dimensions=data.dimensions,
    )

    compliance_score = review_result.get("compliance_score", 0)
    annotations_raw = review_result.get("annotations", [])

    annotations = []
    for a in annotations_raw:
        try:
            annotations.append(Annotation(
                type=a.get("type", "Suggestion"),
                dimension=a.get("dimension", ""),
                content_snippet=a.get("content_snippet", ""),
                violation=a.get("violation", ""),
                legal_reference=a.get("legal_reference", ""),
                matched_case=a.get("matched_case"),
                suggestion=a.get("suggestion", ""),
                start_index=a.get("start_index", 0),
                end_index=a.get("end_index", 0),
            ))
        except Exception as e:
            logger.warning(f"Skipping invalid annotation: {e}")
            continue

    latency_ms = int((time.time() - start_time) * 1000)
    review_id = f"rev_{uuid.uuid4().hex[:12]}"

    draft.compliance_score = compliance_score
    draft.annotations = [a.model_dump() for a in annotations]

    project_result2 = await db.execute(select(Project).where(Project.id == draft.project_id))
    project = project_result2.scalar_one_or_none()
    if project:
        project.compliance_score = compliance_score

    review_log = ReviewLog(
        project_id=draft.project_id,
        draft_version=draft.version,
        score_before=previous_score,
        score_after=compliance_score,
        annotations=[a.model_dump() for a in annotations],
        model_used="DeepSeek-V3.2",
        latency_ms=latency_ms,
    )
    db.add(review_log)
    await db.flush()

    trend_result = await db.execute(
        select(ReviewLog).where(ReviewLog.project_id == draft.project_id).order_by(ReviewLog.created_at.asc())
    )
    trend_logs = trend_result.scalars().all()
    version_history = [
        {"version": log.draft_version, "score": log.score_after, "date": log.created_at.strftime("%Y-%m-%d")}
        for log in trend_logs
    ]

    return ReviewResult(
        review_id=review_id,
        compliance_score=compliance_score,
        previous_score=previous_score,
        annotations=annotations,
        trend_data={"version_history": version_history},
    )


@router.post("/batch", response_model=BatchReviewResult)
async def batch_review(
    data: BatchReviewRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    results = []
    completed = 0
    failed = 0

    for draft_id in data.draft_ids:
        try:
            result = await submit_review(
                ReviewRequest(draft_id=draft_id, mode="batch", dimensions=data.dimensions),
                current_user,
                db,
            )
            results.append({"draft_id": draft_id, "status": "success", "result": result.model_dump()})
            completed += 1
        except Exception as e:
            results.append({"draft_id": draft_id, "status": "failed", "error": str(e)})
            failed += 1

    return BatchReviewResult(
        results=results,
        total=len(data.draft_ids),
        completed=completed,
        failed=failed,
    )


@router.get("/project/{project_id}", response_model=list[ReviewLogRead])
async def get_review_history(
    project_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ReviewLog).where(ReviewLog.project_id == project_id).order_by(ReviewLog.created_at.desc())
    )
    return [ReviewLogRead.model_validate(r) for r in result.scalars().all()]


@router.get("/{review_id}/pdf")
async def export_review_pdf(
    review_id: str,
    draft_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Draft).where(Draft.id == draft_id))
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(status_code=404, detail="草稿不存在")

    project_result = await db.execute(select(Project).where(Project.id == draft.project_id))
    project = project_result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    review_log_result = await db.execute(
        select(ReviewLog).where(ReviewLog.project_id == draft.project_id).order_by(ReviewLog.created_at.desc()).limit(1)
    )
    review_log = review_log_result.scalar_one_or_none()
    if not review_log:
        raise HTTPException(status_code=404, detail="审查记录不存在")

    annotations = []
    if review_log.annotations:
        for a in review_log.annotations:
            try:
                annotations.append(Annotation(**a))
            except Exception:
                continue

    review_result = ReviewResult(
        review_id=review_id,
        compliance_score=review_log.score_after,
        previous_score=review_log.score_before,
        annotations=annotations,
        trend_data=None,
    )

    pdf_bytes = generate_review_pdf(
        project_title=project.title,
        draft_version=draft.version,
        review_result=review_result,
        draft_content=draft.content,
    )

    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="review_report_{review_id}.pdf"',
        },
    )
