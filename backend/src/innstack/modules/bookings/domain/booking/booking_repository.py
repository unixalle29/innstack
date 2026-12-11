from abc import ABC, abstractmethod
from datetime import date
from uuid import UUID

from innstack.modules.bookings.domain.booking.booking import Booking


class BookingRepository(ABC):
    @abstractmethod
    async def save(self, booking: Booking) -> None: ...
    @abstractmethod
    async def find_by_id(self, booking_id: UUID) -> Booking | None: ...
    @abstractmethod
    async def list_by_account_id(self, account_id: UUID) -> list[Booking]: ...
    @abstractmethod
    async def are_dates_available(self, room_id: UUID, check_in: date, check_out: date) -> bool: ...
    @abstractmethod
    async def exists_completed_stay(
        self, account_id: UUID, hotel_id: UUID | None = None, room_id: UUID | None = None
    ) -> bool: ...
