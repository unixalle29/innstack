from dataclasses import dataclass, field
from datetime import datetime
from uuid import UUID

from innstack import SortDirection
from innstack.modules.reviews.domain.review.review_value_objects import (
    ReviewAuthor,
    ReviewContent,
    ReviewSubject,
    ReviewTargetType,
)


@dataclass(slots=True, frozen=True)
class ReviewSummary:
    id: UUID
    subject: ReviewSubject
    author: ReviewAuthor
    content: ReviewContent
    created_at: datetime


@dataclass(slots=True, frozen=True)
class ReviewFilters:
    target_type: ReviewTargetType | None = field(default=None)
    target_id: UUID | None = field(default=None)
    sort: SortDirection = field(default=SortDirection.DESC)


@dataclass(slots=True, frozen=True)
class Reviews:
    items: tuple[ReviewSummary, ...]
    total: int
    average_rating: float
