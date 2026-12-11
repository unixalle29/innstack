from dataclasses import dataclass
from uuid import UUID


@dataclass(slots=True, frozen=True)
class HotelMapMarker:
    hotel_id: UUID
    name: str
    stars: int
    latitude: float
    longitude: float


@dataclass(slots=True, frozen=True)
class HotelMapMarkers:
    items: tuple[HotelMapMarker, ...]
