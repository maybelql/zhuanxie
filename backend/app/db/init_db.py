import asyncio
import logging

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy import select

from app.config import settings
from app.models import Base, User
from app.core.security import hash_password

logger = logging.getLogger(__name__)


async def init_db():
    engine = create_async_engine(settings.DATABASE_URL, echo=False)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables created")

    async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        result = await session.execute(select(User).where(User.email == "admin@patent.com"))
        existing = result.scalar_one_or_none()

        if not existing:
            admin = User(
                email="admin@patent.com",
                name="admin",
                hashed_password=hash_password("admin"),
                role="ADMIN",
            )
            session.add(admin)
            await session.commit()
            logger.info("Default admin user created (email: admin@patent.com, password: admin)")
        else:
            logger.info("Admin user already exists")

    await engine.dispose()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(init_db())
