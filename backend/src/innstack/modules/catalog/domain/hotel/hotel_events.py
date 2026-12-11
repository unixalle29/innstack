from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from innstack import DomainEvent
from innstack.modules.catalog.domain.hotel.hotel_value_objects import (
    HotelAddress,
    HotelClassification,
    HotelDetails,
)

if TYPE_CHECKING:
    from innstack.modules.catalog.domain.hotel.hotel import Hotel


@dataclass(slots=True, frozen=True)
class HotelCreated(DomainEvent):
    id: UUID
    details: HotelDetails
    address: HotelAddress
    classification: HotelClassification

    @staticmethod
    def from_aggregate(hotel: "Hotel") -> "HotelCreated":
        return HotelCreated(
            id=hotel.id, details=hotel.details, address=hotel.address, classification=hotel.classification
        )


@dataclass(slots=True, frozen=True)
class HotelDetailsUpdated(DomainEvent):
    id: UUID
    details: HotelDetails

    @staticmethod
    def from_aggregate(hotel: "Hotel") -> "HotelDetailsUpdated":
        return HotelDetailsUpdated(id=hotel.id, details=hotel.details)


@dataclass(slots=True, frozen=True)
class HotelAddressUpdated(DomainEvent):
    id: UUID
    address: HotelAddress

    @staticmethod
    def from_aggregate(hotel: "Hotel") -> "HotelAddressUpdated":
        return HotelAddressUpdated(id=hotel.id, address=hotel.address)


@dataclass(slots=True, frozen=True)
class HotelClassificationUpdated(DomainEvent):
    id: UUID
    classification: HotelClassification

    @staticmethod
    def from_aggregate(hotel: "Hotel") -> "HotelClassificationUpdated":
        return HotelClassificationUpdated(id=hotel.id, classification=hotel.classification)
