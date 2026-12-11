from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.bookings.domain.booking.booking import Booking
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingGuest, BookingReservation


class BookingFactory(ABC):
    @abstractmethod
    async def create(
        self, account_id: UUID, reservation: BookingReservation, guests: list[BookingGuest]
    ) -> Booking: ...
