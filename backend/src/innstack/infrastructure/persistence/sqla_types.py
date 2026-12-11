from dataclasses import asdict
from typing import Any

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.engine import Dialect
from sqlalchemy.types import TypeDecorator

from innstack.modules.bookings.domain.booking.booking_value_objects import BookingGuest


class BookingGuestList(TypeDecorator[list[BookingGuest]]):
    impl = JSONB
    cache_ok = True

    def process_bind_param(self, value: list[BookingGuest] | None, dialect: Dialect) -> list[dict[str, Any]] | None:
        if value is None:
            return None
        return [asdict(guest) for guest in value]

    def process_result_value(self, value: Any, dialect: Dialect) -> list[BookingGuest] | None:
        if value is None:
            return None
        return [BookingGuest(**guest) for guest in value]
