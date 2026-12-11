from dataclasses import dataclass

from innstack import AccountRole, BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.hotel_map import HotelMapMarkers
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader


@dataclass(slots=True, frozen=True)
class GetHotelMapQuery(UseCase[HotelMapMarkers]): ...


class GetHotelMapHandler(UseCaseHandler[GetHotelMapQuery, HotelMapMarkers]):
    def __init__(self, identity_provider: PrincipalProvider, hotel_reader: HotelReader) -> None:
        self._identity_provider = identity_provider
        self._hotel_reader = hotel_reader

    async def execute(self, request: GetHotelMapQuery) -> HotelMapMarkers:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)
        return await self._hotel_reader.list_map()
