from dataclasses import dataclass
from enum import Enum
from uuid import UUID


class ReviewTargetType(Enum):
    HOTEL = "hotel"
    ROOM = "room"


@dataclass(frozen=True, slots=True)
class ReviewSubject:
    target_type: ReviewTargetType
    target_id: UUID


@dataclass(frozen=True, slots=True)
class ReviewAuthor:
    account_id: UUID
    name: str


@dataclass(frozen=True, slots=True)
class ReviewContent:
    rating: int
    text: str
