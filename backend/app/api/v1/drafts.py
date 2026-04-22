import difflib
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models import User, Project, Draft
from app.schemas import DraftCreate, DraftUpdate, DraftRead, DraftDiff
from app.core.security import get_current_active_user

router = APIRouter(prefix="/drafts", tags=["草稿管理"])


@router.get("/project/{project_id}", response_model=list[DraftRead])
async def list_drafts(
    project_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Draft).where(Draft.project_id == project_id).order_by(Draft.version.desc())
    )
    return [DraftRead.model_validate(d) for d in result.scalars().all()]


@router.post("/project/{project_id}", response_model=DraftRead, status_code=status.HTTP_201_CREATED)
async def create_draft(
    project_id: str,
    data: DraftCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="项目不存在")

    version_result = await db.execute(
        select(Draft).where(Draft.project_id == project_id).order_by(Draft.version.desc()).limit(1)
    )
    latest = version_result.scalar_one_or_none()
    version = (latest.version + 1) if latest else 1

    draft = Draft(project_id=project_id, content=data.content, version=version)
    db.add(draft)
    await db.flush()
    return DraftRead.model_validate(draft)


@router.get("/{draft_id}", response_model=DraftRead)
async def get_draft(
    draft_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Draft).where(Draft.id == draft_id))
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(status_code=404, detail="草稿不存在")
    return DraftRead.model_validate(draft)


@router.patch("/{draft_id}", response_model=DraftRead)
async def update_draft(
    draft_id: str,
    data: DraftUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Draft).where(Draft.id == draft_id))
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(status_code=404, detail="草稿不存在")
    draft.content = data.content
    await db.flush()
    return DraftRead.model_validate(draft)


@router.get("/project/{project_id}/versions", response_model=list[DraftRead])
async def list_versions(
    project_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Draft).where(Draft.project_id == project_id).order_by(Draft.version.desc())
    )
    return [DraftRead.model_validate(d) for d in result.scalars().all()]


@router.get("/project/{project_id}/diff", response_model=DraftDiff)
async def diff_versions(
    project_id: str,
    version_a: int,
    version_b: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result_a = await db.execute(
        select(Draft).where(Draft.project_id == project_id, Draft.version == version_a)
    )
    result_b = await db.execute(
        select(Draft).where(Draft.project_id == project_id, Draft.version == version_b)
    )
    draft_a = result_a.scalar_one_or_none()
    draft_b = result_b.scalar_one_or_none()

    if not draft_a or not draft_b:
        raise HTTPException(status_code=404, detail="指定版本的草稿不存在")

    lines_a = draft_a.content.splitlines()
    lines_b = draft_b.content.splitlines()

    diff = difflib.HtmlDiff().make_table(lines_a, lines_b, f"版本 {version_a}", f"版本 {version_b}")

    additions = sum(1 for line in difflib.unified_diff(lines_a, lines_b) if line.startswith("+"))
    deletions = sum(1 for line in difflib.unified_diff(lines_a, lines_b) if line.startswith("-"))

    return DraftDiff(
        version_a=version_a,
        version_b=version_b,
        diff_html=diff,
        additions=additions,
        deletions=deletions,
    )
