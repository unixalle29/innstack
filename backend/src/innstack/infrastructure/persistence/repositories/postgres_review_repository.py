from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql.operators import eq

from innstack.infrastructure.persistence.integrity_errors import raise_integrity_error
from innstack.modules.reviews.domain.review.review import Review
from innstack.modules.reviews.domain.review.review_repository import ReviewRepository
from innstack.modules.reviews.domain.review.review_value_objects import ReviewSubject


class PostgresReviewRepository(ReviewRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, review: Review) -> None:
        self._session.add(review)
        try:
            await self._session.flush()
        except IntegrityError as error:
            raise_integrity_error(error, unique_message="Review for this hotel or room already exists")

    async def find_by_id(self, review_id: UUID) -> Review | None:
        stmt = select(Review).where(eq(Review.id, review_id))  # type: ignore[call-overload]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    async def exists_by_account_and_target(self, account_id: UUID, target: ReviewSubject) -> bool:
        stmt = (
            select(Review)
            .where(Review.author.account_id == account_id, Review.subject == target)  # type: ignore[misc, arg-type]
            .limit(1)
        )
        return (await self._session.execute(stmt)).first() is not None

    def _reconstitute(self, entity: Review) -> Review:
        object.__setattr__(entity, "domain_events", [])
        return entity
