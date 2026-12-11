from dataclasses import dataclass, field

from innstack import (
    AccountRole,
    BusinessError,
    FailureKind,
    PageRequest,
    PrincipalProvider,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.bookings.application.models.booking_summary import AllBookingFilters, Bookings
from innstack.modules.bookings.application.protocols.booking_reader import BookingReader


@dataclass(slots=True, frozen=True)
class GetAllBookingsQuery(UseCase[Bookings]):
    filters: AllBookingFilters = field(default_factory=AllBookingFilters)
    pagination: PageRequest = field(default_factory=PageRequest)


class GetAllBookingsHandler(UseCaseHandler[GetAllBookingsQuery, Bookings]):
    def __init__(self, identity_provider: PrincipalProvider, booking_reader: BookingReader) -> None:
        self._identity_provider = identity_provider
        self._booking_reader = booking_reader

    async def execute(self, request: GetAllBookingsQuery) -> Bookings:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        return await self._booking_reader.list_all(filters=request.filters, pagination=request.pagination)
