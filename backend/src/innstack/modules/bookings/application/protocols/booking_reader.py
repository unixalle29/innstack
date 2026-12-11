from abc import ABC, abstractmethod
from datetime import date
from uuid import UUID

from innstack import PageRequest
from innstack.modules.bookings.application.models.booking_summary import (
    AllBookingFilters,
    BookingFilters,
    Bookings,
    BookingSummary,
)
from innstack.modules.bookings.application.models.occupied_room_ids import OccupiedRoomIds


class BookingReader(ABC):
    @abstractmethod
    async def list_for_account(
        self, account_id: UUID, filters: BookingFilters, pagination: PageRequest
    ) -> Bookings: ...
    @abstractmethod
    async def list_all(self, filters: AllBookingFilters, pagination: PageRequest) -> Bookings: ...
    @abstractmethod
    async def find_by_id(self, booking_id: UUID) -> BookingSummary | None: ...
    @abstractmethod
    async def list_occupied_room_ids(self, check_in: date, check_out: date) -> OccupiedRoomIds: ...
