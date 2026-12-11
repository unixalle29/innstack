from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from innstack import DomainEvent, Money
from innstack.modules.catalog.domain.room.room_value_objects import (
    RoomDetails,
    RoomSpecification,
)

if TYPE_CHECKING:
    from innstack.modules.catalog.domain.room.room import Room


@dataclass(slots=True, frozen=True)
class RoomCreated(DomainEvent):
    id: UUID
    hotel_id: UUID
    details: RoomDetails
    specification: RoomSpecification
    price: Money

    @staticmethod
    def from_aggregate(room: "Room") -> "RoomCreated":
        return RoomCreated(room.id, room.hotel_id, room.details, room.specification, room.price)


@dataclass(slots=True, frozen=True)
class RoomDetailsUpdated(DomainEvent):
    id: UUID
    details: RoomDetails

    @staticmethod
    def from_aggregate(room: "Room") -> "RoomDetailsUpdated":
        return RoomDetailsUpdated(id=room.id, details=room.details)


@dataclass(slots=True, frozen=True)
class RoomSpecificationUpdated(DomainEvent):
    id: UUID
    specification: RoomSpecification

    @staticmethod
    def from_aggregate(room: "Room") -> "RoomSpecificationUpdated":
        return RoomSpecificationUpdated(id=room.id, specification=room.specification)


@dataclass(slots=True, frozen=True)
class RoomPriceUpdated(DomainEvent):
    id: UUID
    price: Money

    @staticmethod
    def from_aggregate(room: "Room") -> "RoomPriceUpdated":
        return RoomPriceUpdated(id=room.id, price=room.price)
