from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from innstack import DomainEvent, Money
from innstack.modules.bookings.domain.booking.booking_value_objects import (
    BookingGuest,
    BookingReservation,
    BookingStatus,
)

if TYPE_CHECKING:
    from innstack.modules.bookings.domain.booking.booking import Booking


@dataclass(slots=True, frozen=True)
class BookingCreated(DomainEvent):
    id: UUID
    account_id: UUID
    reservation: BookingReservation
    guests: list[BookingGuest]
    total: Money
    status: BookingStatus

    @staticmethod
    def from_aggregate(booking: "Booking") -> "BookingCreated":
        return BookingCreated(
            booking.id, booking.account_id, booking.reservation, booking.guests, booking.total, booking.status
        )


@dataclass(slots=True, frozen=True)
class BookingStatusChanged(DomainEvent):
    id: UUID
    status: BookingStatus

    @staticmethod
    def from_aggregate(booking: "Booking") -> "BookingStatusChanged":
        return BookingStatusChanged(id=booking.id, status=booking.status)
