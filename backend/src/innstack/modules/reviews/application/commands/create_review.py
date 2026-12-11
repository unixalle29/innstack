from dataclasses import dataclass

from innstack import (
    BusinessError,
    DomainEventPublisher,
    FailureKind,
    PrincipalProvider,
    UnitOfWork,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.reviews.application.models.review_summary import ReviewSummary
from innstack.modules.reviews.application.protocols.review_reader import ReviewReader
from innstack.modules.reviews.domain.review.review_factory import ReviewFactory
from innstack.modules.reviews.domain.review.review_repository import ReviewRepository
from innstack.modules.reviews.domain.review.review_value_objects import ReviewContent, ReviewSubject


@dataclass(slots=True, frozen=True)
class CreateReviewCommand(UseCase[ReviewSummary]):
    subject: ReviewSubject
    content: ReviewContent


class CreateReviewHandler(UseCaseHandler[CreateReviewCommand, ReviewSummary]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        review_factory: ReviewFactory,
        review_repository: ReviewRepository,
        review_reader: ReviewReader,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._review_factory = review_factory
        self._review_repository = review_repository
        self._review_reader = review_reader
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: CreateReviewCommand) -> ReviewSummary:
        account_id = self._identity_provider.get_principal().account_id

        review = await self._review_factory.create(
            account_id=account_id, subject=request.subject, content=request.content
        )
        await self._review_repository.save(review=review)
        for notification in review.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._review_reader.find_by_id(review_id=review.id)
        if summary is None:
            message = f"Review '{review.id}' not found after creation"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
