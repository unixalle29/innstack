from dataclasses import dataclass, field

from innstack import PageRequest, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.room_summary import (
    RoomFilters,
    Rooms,
)
from innstack.modules.catalog.application.protocols.room_reader import RoomReader


@dataclass(slots=True, frozen=True)
class GetRoomsQuery(UseCase[Rooms]):
    filters: RoomFilters = field(default_factory=RoomFilters)
    pagination: PageRequest = field(default_factory=PageRequest)


class GetRoomsHandler(UseCaseHandler[GetRoomsQuery, Rooms]):
    def __init__(self, identity_provider: PrincipalProvider, room_reader: RoomReader) -> None:
        self._identity_provider = identity_provider
        self._room_reader = room_reader

    async def execute(self, request: GetRoomsQuery) -> Rooms:
        self._identity_provider.get_principal()
        return await self._room_reader.list_all(filters=request.filters, pagination=request.pagination)
