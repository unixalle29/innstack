from dataclasses import dataclass, field
from datetime import datetime
from uuid import UUID

from innstack import Money, SortDirection
from innstack.modules.catalog.domain.hotel.hotel_value_objects import PropertyType
from innstack.modules.catalog.domain.room.room_value_objects import (
    RoomCategory,
    RoomDetails,
    RoomSpecification,
)


@dataclass(slots=True, frozen=True)
class RoomSummary:
    id: UUID
    hotel_id: UUID
    details: RoomDetails
    specification: RoomSpecification
    price: Money
    created_at: datetime
    updated_at: datetime


@dataclass(slots=True, frozen=True)
class RoomFilters:
    hotel_id: UUID | None = field(default=None)
    city: str | None = field(default=None)
    guests: int | None = field(default=None)
    max_price: Money | None = field(default=None)
    categories: list[RoomCategory] = field(default_factory=list)
    stars: list[int] = field(default_factory=list)
    property_types: list[PropertyType] = field(default_factory=list)
    min_area: float | None = field(default=None)
    max_area: float | None = field(default=None)
    excluded_room_ids: list[UUID] = field(default_factory=list)
    sort: SortDirection = field(default=SortDirection.ASC)


@dataclass(slots=True, frozen=True)
class Rooms:
    items: tuple[RoomSummary, ...]
    total: int
