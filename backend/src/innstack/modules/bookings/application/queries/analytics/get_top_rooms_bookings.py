from dataclasses import dataclass

from innstack import (
    AccountRole,
    BusinessError,
    FailureKind,
    PrincipalProvider,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.bookings.application.models.analytics_metrics import (
    AnalyticsRoomBookingsFilters,
    AnalyticsRoomBookingsMetric,
)
from innstack.modules.bookings.application.protocols.analytics_reader import AnalyticsReader


@dataclass(slots=True, frozen=True)
class GetTopRoomsBookingsQuery(UseCase[tuple[AnalyticsRoomBookingsMetric, ...]]):
    filters: AnalyticsRoomBookingsFilters


class GetTopRoomsBookingsHandler(UseCaseHandler[GetTopRoomsBookingsQuery, tuple[AnalyticsRoomBookingsMetric, ...]]):
    def __init__(self, identity_provider: PrincipalProvider, analytics_reader: AnalyticsReader) -> None:
        self._identity_provider = identity_provider
        self._analytics_reader = analytics_reader

    async def execute(self, request: GetTopRoomsBookingsQuery) -> tuple[AnalyticsRoomBookingsMetric, ...]:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        return await self._analytics_reader.list_top_rooms_bookings(request.filters)
