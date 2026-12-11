from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from innstack import DomainEvent
from innstack.modules.reviews.domain.review.review_value_objects import (
    ReviewAuthor,
    ReviewContent,
    ReviewSubject,
)

if TYPE_CHECKING:
    from innstack.modules.reviews.domain.review.review import Review


@dataclass(slots=True, frozen=True)
class ReviewCreated(DomainEvent):
    id: UUID
    subject: ReviewSubject
    author: ReviewAuthor
    content: ReviewContent

    @staticmethod
    def from_aggregate(review: "Review") -> "ReviewCreated":
        return ReviewCreated(
            id=review.id,
            subject=review.subject,
            author=review.author,
            content=review.content,
        )
