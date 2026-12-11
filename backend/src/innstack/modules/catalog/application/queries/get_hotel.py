from dataclasses import dataclass
from uuid import UUID

from innstack import BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.hotel_summary import HotelSummary
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader


@dataclass(slots=True, frozen=True)
class GetHotelQuery(UseCase[HotelSummary]):
    hotel_id: UUID


class GetHotelHandler(UseCaseHandler[GetHotelQuery, HotelSummary]):
    def __init__(self, identity_provider: PrincipalProvider, hotel_reader: HotelReader) -> None:
        self._identity_provider = identity_provider
        self._hotel_reader = hotel_reader

    async def execute(self, request: GetHotelQuery) -> HotelSummary:
        self._identity_provider.get_principal()
        hotel = await self._hotel_reader.find_by_id(hotel_id=request.hotel_id)
        if hotel is None:
            message = f"Hotel '{request.hotel_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return hotel
