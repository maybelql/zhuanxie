import json
import logging
import time
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models import User, Project, Asset, Draft, ReviewLog
from app.schemas import AssetRead, ReviewResult, Annotation
from app.core.security import get_current_active_user
from app.agents.reverse_engineering.agent import (
    run_vision_parse,
    run_code_analyze,
    run_tech_effect_infer,
    run_draft_generate_stream,
    run_draft_generate,
)
from app.agents.compliance_review.agent import run_compliance_review

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/generate", tags=["智能生成"])


@router.post("/parse-image", response_model=dict)
async def parse_image(
    project_id: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="项目不存在")

    image_bytes = await file.read()
    topology_data = await run_vision_parse(image_bytes)

    asset = Asset(
        project_id=project_id,
        type="IMAGE",
        file_name=file.filename,
        file_path=f"{project_id}/{file.filename}",
        extracted_data=topology_data,
    )
    db.add(asset)
    await db.flush()

    return {
        "asset_id": asset.id,
        "topology_data": topology_data,
    }


@router.post("/analyze-code", response_model=dict)
async def analyze_code_endpoint(
    project_id: str = Form(...),
    code: str = Form(...),
    language: str = Form("python"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="项目不存在")

    code_analysis = await run_code_analyze(code, language)

    asset = Asset(
        project_id=project_id,
        type="CODE",
        file_name=f"code_{language}_{int(time.time())}.txt",
        file_path=f"{project_id}/code_{int(time.time())}.txt",
        extracted_data=code_analysis,
    )
    db.add(asset)
    await db.flush()

    return {
        "asset_id": asset.id,
        "code_analysis": code_analysis,
    }


@router.post("/draft/stream")
async def generate_draft_stream_endpoint(
    project_id: str = Form(...),
    topology_data: str = Form(...),
    code_analysis: str = Form(...),
    tech_effects: str = Form("[]"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="项目不存在")

    topology = json.loads(topology_data)
    code_analysis_data = json.loads(code_analysis)
    effects = json.loads(tech_effects)

    async def event_generator():
        full_content = ""
        async for chunk in run_draft_generate_stream(topology, code_analysis_data, effects):
            full_content += chunk
            yield f"data: {json.dumps({'content': chunk}, ensure_ascii=False)}\n\n"

        version_result = await db.execute(
            select(Draft).where(Draft.project_id == project_id).order_by(Draft.version.desc()).limit(1)
        )
        latest = version_result.scalar_one_or_none()
        version = (latest.version + 1) if latest else 1

        draft = Draft(
            project_id=project_id,
            content=full_content,
            version=version,
        )
        db.add(draft)
        await db.flush()

        yield f"data: {json.dumps({'done': True, 'draft_id': draft.id, 'version': version}, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/tech-effects", response_model=dict)
async def infer_tech_effects_endpoint(
    project_id: str = Form(...),
    topology_data: str = Form(...),
    code_analysis: str = Form(...),
    current_user: User = Depends(get_current_active_user),
):
    topology = json.loads(topology_data)
    code_analysis_data = json.loads(code_analysis)
    effects = await run_tech_effect_infer(topology, code_analysis_data)
    return {"tech_effects": effects}
