from dataclasses import dataclass, field

from innstack import PageRequest, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.bookings.application.models.booking_summary import BookingFilters, Bookings
from innstack.modules.bookings.application.protocols.booking_reader import BookingReader


@dataclass(slots=True, frozen=True)
class GetBookingsQuery(UseCase[Bookings]):
    filters: BookingFilters = field(default_factory=BookingFilters)
    pagination: PageRequest = field(default_factory=PageRequest)


class GetBookingsHandler(UseCaseHandler[GetBookingsQuery, Bookings]):
    def __init__(self, identity_provider: PrincipalProvider, booking_reader: BookingReader) -> None:
        self._identity_provider = identity_provider
        self._booking_reader = booking_reader

    async def execute(self, request: GetBookingsQuery) -> Bookings:
        principal = self._identity_provider.get_principal()
        return await self._booking_reader.list_for_account(
            account_id=principal.account_id, filters=request.filters, pagination=request.pagination
        )
