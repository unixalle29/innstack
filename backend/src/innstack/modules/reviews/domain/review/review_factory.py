from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.reviews.domain.review.review import Review
from innstack.modules.reviews.domain.review.review_value_objects import ReviewContent, ReviewSubject


class ReviewFactory(ABC):
    @abstractmethod
    async def create(self, account_id: UUID, subject: ReviewSubject, content: ReviewContent) -> Review: ...
