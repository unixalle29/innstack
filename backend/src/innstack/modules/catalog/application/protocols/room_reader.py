from abc import ABC, abstractmethod
from uuid import UUID

from innstack import PageRequest
from innstack.modules.catalog.application.models.room_map import RoomMapMarkers
from innstack.modules.catalog.application.models.room_summary import (
    RoomFilters,
    Rooms,
    RoomSummary,
)


class RoomReader(ABC):
    @abstractmethod
    async def list_all(self, filters: RoomFilters, pagination: PageRequest) -> Rooms: ...
    @abstractmethod
    async def list_map(self, filters: RoomFilters) -> RoomMapMarkers: ...
    @abstractmethod
    async def find_by_id(self, room_id: UUID) -> RoomSummary | None: ...
