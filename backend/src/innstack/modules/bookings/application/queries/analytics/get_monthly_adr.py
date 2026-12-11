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
    AnalyticsAdrFilters,
    AnalyticsAdrMetric,
)
from innstack.modules.bookings.application.protocols.analytics_reader import AnalyticsReader


@dataclass(slots=True, frozen=True)
class GetMonthlyAdrQuery(UseCase[tuple[AnalyticsAdrMetric, ...]]):
    filters: AnalyticsAdrFilters


class GetMonthlyAdrHandler(UseCaseHandler[GetMonthlyAdrQuery, tuple[AnalyticsAdrMetric, ...]]):
    def __init__(self, identity_provider: PrincipalProvider, analytics_reader: AnalyticsReader) -> None:
        self._identity_provider = identity_provider
        self._analytics_reader = analytics_reader

    async def execute(self, request: GetMonthlyAdrQuery) -> tuple[AnalyticsAdrMetric, ...]:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        return await self._analytics_reader.list_monthly_adr(request.filters)
