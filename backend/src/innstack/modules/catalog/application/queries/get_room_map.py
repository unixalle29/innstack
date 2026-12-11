from dataclasses import dataclass, field

from innstack import PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.room_map import RoomMapMarkers
from innstack.modules.catalog.application.models.room_summary import RoomFilters
from innstack.modules.catalog.application.protocols.room_reader import RoomReader


@dataclass(slots=True, frozen=True)
class GetRoomMapQuery(UseCase[RoomMapMarkers]):
    filters: RoomFilters = field(default_factory=RoomFilters)


class GetRoomMapHandler(UseCaseHandler[GetRoomMapQuery, RoomMapMarkers]):
    def __init__(self, identity_provider: PrincipalProvider, room_reader: RoomReader) -> None:
        self._identity_provider = identity_provider
        self._room_reader = room_reader

    async def execute(self, request: GetRoomMapQuery) -> RoomMapMarkers:
        self._identity_provider.get_principal()
        return await self._room_reader.list_map(filters=request.filters)
