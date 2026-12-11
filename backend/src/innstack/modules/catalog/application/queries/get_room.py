from dataclasses import dataclass
from uuid import UUID

from innstack import BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.room_summary import RoomSummary
from innstack.modules.catalog.application.protocols.room_reader import RoomReader


@dataclass(slots=True, frozen=True)
class GetRoomQuery(UseCase[RoomSummary]):
    room_id: UUID


class GetRoomHandler(UseCaseHandler[GetRoomQuery, RoomSummary]):
    def __init__(self, identity_provider: PrincipalProvider, room_reader: RoomReader) -> None:
        self._identity_provider = identity_provider
        self._room_reader = room_reader

    async def execute(self, request: GetRoomQuery) -> RoomSummary:
        self._identity_provider.get_principal()
        room = await self._room_reader.find_by_id(room_id=request.room_id)
        if room is None:
            message = f"Room '{request.room_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return room
