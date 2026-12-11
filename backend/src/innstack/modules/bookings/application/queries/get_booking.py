from dataclasses import dataclass
from uuid import UUID

from innstack import AccountRole, BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.bookings.application.models.booking_summary import BookingSummary
from innstack.modules.bookings.application.protocols.booking_reader import BookingReader


@dataclass(slots=True, frozen=True)
class GetBookingQuery(UseCase[BookingSummary]):
    booking_id: UUID


class GetBookingHandler(UseCaseHandler[GetBookingQuery, BookingSummary]):
    def __init__(self, identity_provider: PrincipalProvider, booking_reader: BookingReader) -> None:
        self._identity_provider = identity_provider
        self._booking_reader = booking_reader

    async def execute(self, request: GetBookingQuery) -> BookingSummary:
        principal = self._identity_provider.get_principal()
        booking = await self._booking_reader.find_by_id(booking_id=request.booking_id)
        if booking is None or (principal.role is not AccountRole.ADMIN and booking.account_id != principal.account_id):
            message = f"Booking '{request.booking_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return booking
