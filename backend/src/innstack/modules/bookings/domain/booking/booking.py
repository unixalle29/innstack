from dataclasses import dataclass, field
from uuid import UUID, uuid4

from innstack import AggregateRoot, Money
from innstack.modules.bookings.domain.booking.booking_events import (
    BookingCreated,
    BookingStatusChanged,
)
from innstack.modules.bookings.domain.booking.booking_value_objects import (
    BookingGuest,
    BookingReservation,
    BookingStatus,
)


@dataclass(kw_only=True)
class Booking(AggregateRoot[UUID]):
    id: UUID = field(default_factory=uuid4)
    account_id: UUID
    reservation: BookingReservation
    guests: list[BookingGuest]
    total: Money
    status: BookingStatus = BookingStatus.CONFIRMED

    def change_status(self, status: BookingStatus) -> None:
        self.status = status
        self.record_domain_event(event=BookingStatusChanged.from_aggregate(self))

    @staticmethod
    def create(
        account_id: UUID, reservation: BookingReservation, guests: list[BookingGuest], total: Money
    ) -> "Booking":
        booking = Booking(account_id=account_id, reservation=reservation, guests=guests, total=total)
        booking.record_domain_event(event=BookingCreated.from_aggregate(booking))
        return booking
