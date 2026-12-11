from dataclasses import dataclass
from datetime import date
from enum import Enum
from uuid import UUID


class BookingStatus(Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"


@dataclass(frozen=True, slots=True)
class BookingGuest:
    last_name: str
    first_name: str
    middle_name: str
    phone: str
    age: int


@dataclass(frozen=True, slots=True)
class BookingReservation:
    hotel_id: UUID
    room_id: UUID
    check_in: date
    check_out: date
