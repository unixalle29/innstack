from typing import Any
from uuid import UUID

from sqlalchemy import Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.operators import eq

from innstack import PageRequest, SortDirection
from innstack.infrastructure.persistence.database_schema import REVIEWS_TABLE
from innstack.modules.reviews.application.models.review_summary import (
    ReviewFilters,
    Reviews,
    ReviewSummary,
)
from innstack.modules.reviews.application.protocols.review_reader import ReviewReader
from innstack.modules.reviews.domain.review.review_value_objects import (
    ReviewAuthor,
    ReviewContent,
    ReviewSubject,
    ReviewTargetType,
)


class PostgresReviewReader(ReviewReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _to_summary(self, row: Row[Any]) -> ReviewSummary:
        return ReviewSummary(
            id=row.id,
            subject=ReviewSubject(
                target_type=ReviewTargetType(row.target_type),
                target_id=row.target_id,
            ),
            author=ReviewAuthor(account_id=row.account_id, name=row.author_name),
            content=ReviewContent(rating=row.rating, text=row.text),
            created_at=row.created_at,
        )

    async def find_by_id(self, review_id: UUID) -> ReviewSummary | None:
        stmt = select(REVIEWS_TABLE).where(eq(REVIEWS_TABLE.c.id, review_id))
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    async def list_all(self, filters: ReviewFilters, pagination: PageRequest) -> Reviews:
        conditions = []
        if filters.target_type:
            conditions.append(eq(REVIEWS_TABLE.c.target_type, filters.target_type))
        if filters.target_id:
            conditions.append(eq(REVIEWS_TABLE.c.target_id, filters.target_id))

        stmt = select(REVIEWS_TABLE).where(*conditions)
        count_stmt = select(func.count()).select_from(REVIEWS_TABLE).where(*conditions)
        average_stmt = select(func.avg(REVIEWS_TABLE.c.rating)).where(*conditions)

        if filters.sort is SortDirection.ASC:
            stmt = stmt.order_by(REVIEWS_TABLE.c.created_at.asc())
        else:
            stmt = stmt.order_by(REVIEWS_TABLE.c.created_at.desc())

        stmt = stmt.offset(pagination.offset).limit(pagination.limit)
        rows = (await self._session.execute(stmt)).all()
        total = (await self._session.execute(count_stmt)).scalar_one()
        average = (await self._session.execute(average_stmt)).scalar_one_or_none()
        return Reviews(
            items=tuple(self._to_summary(row) for row in rows),
            total=total,
            average_rating=round(float(average or 0), 1),
        )
