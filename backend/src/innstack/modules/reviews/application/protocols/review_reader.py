from abc import ABC, abstractmethod
from uuid import UUID

from innstack import PageRequest
from innstack.modules.reviews.application.models.review_summary import ReviewFilters, Reviews, ReviewSummary


class ReviewReader(ABC):
    @abstractmethod
    async def list_all(self, filters: ReviewFilters, pagination: PageRequest) -> Reviews: ...
    @abstractmethod
    async def find_by_id(self, review_id: UUID) -> ReviewSummary | None: ...
