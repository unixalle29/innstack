from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.catalog.domain.hotel.hotel import Hotel


class HotelRepository(ABC):
    @abstractmethod
    async def save(self, hotel: Hotel) -> None: ...
    @abstractmethod
    async def find_by_id(self, hotel_id: UUID) -> Hotel | None: ...
