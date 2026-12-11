from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.reviews.domain.review.review_value_objects import ReviewSubject


class ReviewStayAcl(ABC):
    @abstractmethod
    async def has_completed_stay(self, account_id: UUID, subject: ReviewSubject) -> bool: ...
