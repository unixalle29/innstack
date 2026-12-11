from uuid import UUID

from innstack.modules.bookings.domain.booking.booking_repository import BookingRepository
from innstack.modules.reviews.application.protocols.review_stay_acl import ReviewStayAcl
from innstack.modules.reviews.domain.review.review_value_objects import ReviewSubject, ReviewTargetType


class BookingReviewStayAcl(ReviewStayAcl):
    def __init__(self, booking_repository: BookingRepository) -> None:
        self._booking_repository = booking_repository

    async def has_completed_stay(self, account_id: UUID, subject: ReviewSubject) -> bool:
        if subject.target_type is ReviewTargetType.HOTEL:
            return await self._booking_repository.exists_completed_stay(
                account_id=account_id, hotel_id=subject.target_id
            )

        return await self._booking_repository.exists_completed_stay(account_id=account_id, room_id=subject.target_id)
