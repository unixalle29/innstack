from dataclasses import dataclass, field
from uuid import UUID, uuid4

from innstack import AggregateRoot
from innstack.modules.reviews.domain.review.review_events import ReviewCreated
from innstack.modules.reviews.domain.review.review_value_objects import (
    ReviewAuthor,
    ReviewContent,
    ReviewSubject,
)


@dataclass(kw_only=True)
class Review(AggregateRoot[UUID]):
    id: UUID = field(default_factory=uuid4)
    subject: ReviewSubject
    author: ReviewAuthor
    content: ReviewContent

    @staticmethod
    def create(*, subject: ReviewSubject, author: ReviewAuthor, content: ReviewContent) -> "Review":
        review = Review(subject=subject, author=author, content=content)
        review.record_domain_event(event=ReviewCreated.from_aggregate(review))
        return review
