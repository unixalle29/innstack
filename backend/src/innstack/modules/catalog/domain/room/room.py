from dataclasses import dataclass, field
from uuid import UUID, uuid4

from innstack import AggregateRoot, Money
from innstack.modules.catalog.domain.room.room_events import (
    RoomCreated,
    RoomDetailsUpdated,
    RoomPriceUpdated,
    RoomSpecificationUpdated,
)
from innstack.modules.catalog.domain.room.room_value_objects import (
    RoomDetails,
    RoomSpecification,
)


@dataclass(kw_only=True)
class Room(AggregateRoot[UUID]):
    id: UUID = field(default_factory=uuid4)
    hotel_id: UUID
    details: RoomDetails
    specification: RoomSpecification
    price: Money

    def update_details(self, details: RoomDetails) -> None:
        self.details = details
        self.record_domain_event(event=RoomDetailsUpdated.from_aggregate(self))

    def update_specification(self, specification: RoomSpecification) -> None:
        self.specification = specification
        self.record_domain_event(event=RoomSpecificationUpdated.from_aggregate(self))

    def update_price(self, price: Money) -> None:
        self.price = price
        self.record_domain_event(event=RoomPriceUpdated.from_aggregate(self))

    @staticmethod
    def create(hotel_id: UUID, details: RoomDetails, specification: RoomSpecification, price: Money) -> "Room":
        room = Room(hotel_id=hotel_id, details=details, specification=specification, price=price)
        room.record_domain_event(event=RoomCreated.from_aggregate(room))
        return room
