from dataclasses import dataclass
from enum import Enum


class PropertyType(Enum):
    HOTEL = "hotel"
    APARTMENT = "apartment"
    GUEST_HOUSE = "guest_house"


@dataclass(frozen=True, slots=True)
class HotelDetails:
    name: str
    description: str


@dataclass(frozen=True, slots=True)
class HotelAddress:
    city: str
    street: str
    building: str
    latitude: float
    longitude: float


@dataclass(frozen=True, slots=True)
class HotelClassification:
    property_type: PropertyType
    stars: int
