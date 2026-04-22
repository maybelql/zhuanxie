from fastapi import APIRouter
from app.api.v1 import auth, projects, assets, drafts, reviews, generate, settings

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(projects.router)
api_router.include_router(assets.router)
api_router.include_router(drafts.router)
api_router.include_router(reviews.router)
api_router.include_router(generate.router)
api_router.include_router(settings.router)
