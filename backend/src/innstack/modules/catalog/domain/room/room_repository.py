from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.catalog.domain.room.room import Room


class RoomRepository(ABC):
    @abstractmethod
    async def save(self, room: Room) -> None: ...
    @abstractmethod
    async def find_by_id(self, room_id: UUID) -> Room | None: ...
    @abstractmethod
    async def find_by_hotel_id(self, hotel_id: UUID) -> list[Room]: ...
