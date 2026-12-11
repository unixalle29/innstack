from dataclasses import dataclass
from uuid import UUID


@dataclass(slots=True, frozen=True)
class RoomMapMarker:
    room_id: UUID
    hotel_id: UUID
    latitude: float
    longitude: float
    price: int


@dataclass(slots=True, frozen=True)
class RoomMapMarkers:
    items: tuple[RoomMapMarker, ...]
