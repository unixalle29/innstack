from uuid import UUID

from innstack import BusinessError, FailureKind
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader
from innstack.modules.catalog.application.protocols.room_reader import RoomReader
from innstack.modules.identity.application.protocols.account_reader import AccountReader
from innstack.modules.reviews.application.protocols.review_stay_acl import ReviewStayAcl
from innstack.modules.reviews.domain.review.review import Review
from innstack.modules.reviews.domain.review.review_factory import ReviewFactory
from innstack.modules.reviews.domain.review.review_repository import ReviewRepository
from innstack.modules.reviews.domain.review.review_value_objects import (
    ReviewAuthor,
    ReviewContent,
    ReviewSubject,
    ReviewTargetType,
)


class AccountReviewFactory(ReviewFactory):
    def __init__(
        self,
        account_reader: AccountReader,
        hotel_reader: HotelReader,
        room_reader: RoomReader,
        review_repository: ReviewRepository,
        review_stay_acl: ReviewStayAcl,
    ) -> None:
        self._account_reader = account_reader
        self._hotel_reader = hotel_reader
        self._room_reader = room_reader
        self._review_repository = review_repository
        self._review_stay_acl = review_stay_acl

    async def create(self, account_id: UUID, subject: ReviewSubject, content: ReviewContent) -> Review:
        if await self._review_repository.exists_by_account_and_target(account_id=account_id, target=subject):
            message = "Review for this hotel or room already exists"
            raise BusinessError(error_message=message, error_type=FailureKind.ALREADY_EXISTS)

        account = await self._account_reader.find_by_id(account_id=account_id)
        if account is None:
            message = f"Account '{account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        target_exists = (
            await self._hotel_reader.find_by_id(hotel_id=subject.target_id) is not None
            if subject.target_type is ReviewTargetType.HOTEL
            else await self._room_reader.find_by_id(room_id=subject.target_id) is not None
        )
        if not target_exists:
            message = f"Review target '{subject.target_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        if not await self._review_stay_acl.has_completed_stay(account_id=account_id, subject=subject):
            message = "Review can only be left for a completed stay at the selected hotel or room"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        name = f"{account.profile.first_name} {account.profile.last_name}"
        return Review.create(subject=subject, author=ReviewAuthor(account_id=account_id, name=name), content=content)
