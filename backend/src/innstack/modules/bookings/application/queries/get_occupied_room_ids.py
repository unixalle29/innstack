from dataclasses import dataclass
from datetime import date

from innstack import PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.bookings.application.models.occupied_room_ids import OccupiedRoomIds
from innstack.modules.bookings.application.protocols.booking_reader import BookingReader


@dataclass(slots=True, frozen=True)
class GetOccupiedRoomIdsQuery(UseCase[OccupiedRoomIds]):
    check_in: date
    check_out: date


class GetOccupiedRoomIdsHandler(UseCaseHandler[GetOccupiedRoomIdsQuery, OccupiedRoomIds]):
    def __init__(self, identity_provider: PrincipalProvider, booking_reader: BookingReader) -> None:
        self._identity_provider = identity_provider
        self._booking_reader = booking_reader

    async def execute(self, request: GetOccupiedRoomIdsQuery) -> OccupiedRoomIds:
        self._identity_provider.get_principal()
        return await self._booking_reader.list_occupied_room_ids(check_in=request.check_in, check_out=request.check_out)
