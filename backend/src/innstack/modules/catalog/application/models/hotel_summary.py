from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from innstack.modules.catalog.domain.hotel.hotel_value_objects import (
    HotelAddress,
    HotelClassification,
    HotelDetails,
)


@dataclass(slots=True, frozen=True)
class HotelSummary:
    id: UUID
    details: HotelDetails
    address: HotelAddress
    classification: HotelClassification
    created_at: datetime
    updated_at: datetime


@dataclass(slots=True, frozen=True)
class Hotels:
    items: tuple[HotelSummary, ...]
    total: int
