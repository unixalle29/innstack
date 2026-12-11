from dataclasses import dataclass, field
from datetime import date, datetime
from uuid import UUID

from innstack import Money, SortDirection
from innstack.modules.bookings.domain.booking.booking_value_objects import (
    BookingGuest,
    BookingReservation,
    BookingStatus,
)


@dataclass(slots=True, frozen=True)
class BookingSummary:
    id: UUID
    account_id: UUID
    reservation: BookingReservation
    guests: tuple[BookingGuest, ...]
    total: Money
    status: BookingStatus
    created_at: datetime
    updated_at: datetime


@dataclass(slots=True, frozen=True)
class BookingFilters:
    hotel_id: UUID | None = field(default=None)
    room_id: UUID | None = field(default=None)
    status: BookingStatus | None = field(default=None)
    check_in_from: date | None = field(default=None)
    check_in_to: date | None = field(default=None)
    sort: SortDirection = field(default=SortDirection.DESC)


@dataclass(slots=True, frozen=True)
class AllBookingFilters:
    account_id: UUID | None = field(default=None)
    hotel_id: UUID | None = field(default=None)
    room_id: UUID | None = field(default=None)
    status: BookingStatus | None = field(default=None)
    check_in_from: date | None = field(default=None)
    check_in_to: date | None = field(default=None)
    sort: SortDirection = field(default=SortDirection.DESC)


@dataclass(slots=True, frozen=True)
class Bookings:
    items: tuple[BookingSummary, ...]
    total: int
