from dataclasses import dataclass
from enum import Enum


class RoomCategory(Enum):
    STANDARD = "standard"
    COMFORT = "comfort"
    SUITE = "suite"
    FAMILY = "family"


@dataclass(frozen=True, slots=True)
class RoomDetails:
    name: str
    description: str


@dataclass(frozen=True, slots=True)
class RoomSpecification:
    category: RoomCategory
    capacity: int
    area: float
