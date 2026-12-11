from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.reviews.domain.review.review import Review
from innstack.modules.reviews.domain.review.review_value_objects import ReviewSubject


class ReviewRepository(ABC):
    @abstractmethod
    async def save(self, review: Review) -> None: ...
    @abstractmethod
    async def find_by_id(self, review_id: UUID) -> Review | None: ...
    @abstractmethod
    async def exists_by_account_and_target(self, account_id: UUID, target: ReviewSubject) -> bool: ...
