from abc import ABC, abstractmethod
from uuid import UUID

from innstack import PageRequest
from innstack.modules.catalog.application.models.hotel_map import HotelMapMarkers
from innstack.modules.catalog.application.models.hotel_summary import Hotels, HotelSummary


class HotelReader(ABC):
    @abstractmethod
    async def find_by_id(self, hotel_id: UUID) -> HotelSummary | None: ...
    @abstractmethod
    async def list_all(self, pagination: PageRequest) -> Hotels: ...
    @abstractmethod
    async def list_map(self) -> HotelMapMarkers: ...
