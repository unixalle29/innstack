from dataclasses import dataclass, field
from uuid import UUID, uuid4

from innstack import AggregateRoot
from innstack.modules.catalog.domain.hotel.hotel_events import (
    HotelAddressUpdated,
    HotelClassificationUpdated,
    HotelCreated,
    HotelDetailsUpdated,
)
from innstack.modules.catalog.domain.hotel.hotel_value_objects import (
    HotelAddress,
    HotelClassification,
    HotelDetails,
)


@dataclass(kw_only=True)
class Hotel(AggregateRoot[UUID]):
    id: UUID = field(default_factory=uuid4)
    details: HotelDetails
    address: HotelAddress
    classification: HotelClassification

    def update_details(self, details: HotelDetails) -> None:
        self.details = details
        self.record_domain_event(event=HotelDetailsUpdated.from_aggregate(self))

    def update_address(self, address: HotelAddress) -> None:
        self.address = address
        self.record_domain_event(event=HotelAddressUpdated.from_aggregate(self))

    def update_classification(self, classification: HotelClassification) -> None:
        self.classification = classification
        self.record_domain_event(event=HotelClassificationUpdated.from_aggregate(self))

    @staticmethod
    def create(details: HotelDetails, address: HotelAddress, classification: HotelClassification) -> "Hotel":
        hotel = Hotel(details=details, address=address, classification=classification)
        hotel.record_domain_event(event=HotelCreated.from_aggregate(hotel))
        return hotel
