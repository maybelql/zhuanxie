from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models import User, Project, Asset
from app.schemas import AssetRead
from app.core.security import get_current_active_user

router = APIRouter(prefix="/assets", tags=["资产管理"])


@router.get("/", response_model=list[AssetRead])
async def list_all_assets(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Asset)
        .join(Project, Asset.project_id == Project.id)
        .where(Project.user_id == current_user.id)
        .order_by(Asset.created_at.desc())
    )
    return [AssetRead.model_validate(a) for a in result.scalars().all()]


@router.get("/project/{project_id}", response_model=list[AssetRead])
async def list_assets(
    project_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Asset).where(Asset.project_id == project_id)
    )
    return [AssetRead.model_validate(a) for a in result.scalars().all()]


@router.post("/project/{project_id}", response_model=AssetRead, status_code=status.HTTP_201_CREATED)
async def upload_asset(
    project_id: str,
    type: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Project).where(Project.id == project_id, Project.user_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="项目不存在")

    file_path = f"{project_id}/{file.filename}"
    asset = Asset(
        project_id=project_id,
        type=type,
        file_name=file.filename,
        file_path=file_path,
    )
    db.add(asset)
    await db.flush()
    return AssetRead.model_validate(asset)


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(
    asset_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="资产不存在")
    await db.delete(asset)
