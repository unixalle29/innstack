from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from innstack.modules.catalog.domain.hotel.hotel_value_objects import PropertyType
from innstack.modules.catalog.domain.room.room_value_objects import RoomCategory


class CatalogCitySuggestionDetailsResponse(BaseModel):
    city: str = Field(description="Canonical city name.")
    region: str = Field(description="Region name.")
    region_type: str | None = Field(default=None, serialization_alias="regionType", description="Short region type.")
    region_type_full: str | None = Field(
        default=None,
        serialization_alias="regionTypeFull",
        description="Full region type.",
    )


class CatalogCitySuggestionCoordinatesResponse(BaseModel):
    latitude: float | None = Field(default=None, description="Latitude.")
    longitude: float | None = Field(default=None, description="Longitude.")


class CatalogCitySuggestionResponse(BaseModel):
    details: CatalogCitySuggestionDetailsResponse = Field(description="City details.")
    coordinates: CatalogCitySuggestionCoordinatesResponse = Field(description="City coordinates.")


class CatalogCitySuggestionListResponse(BaseModel):
    items: list[CatalogCitySuggestionResponse] = Field(description="City suggestions.")


class CatalogAddressSuggestionResponse(BaseModel):
    value: str = Field(description="Full address suggestion.")
    city: str | None = Field(default=None, description="City name.")
    street: str | None = Field(default=None, description="Street name.")
    house: str | None = Field(default=None, description="House number.")
    latitude: float | None = Field(default=None, description="Latitude.")
    longitude: float | None = Field(default=None, description="Longitude.")


class CatalogAddressSuggestionListResponse(BaseModel):
    items: list[CatalogAddressSuggestionResponse] = Field(description="Address suggestions.")


class CatalogHotelDetailsResponse(BaseModel):
    name: str = Field(description="Hotel name.")
    description: str = Field(description="Hotel description.")


class CatalogHotelAddressResponse(BaseModel):
    city: str = Field(description="City name.")
    street: str = Field(description="Street name.")
    building: str = Field(description="Building number.")
    latitude: float = Field(description="Latitude.")
    longitude: float = Field(description="Longitude.")


class CatalogHotelClassificationResponse(BaseModel):
    property_type: PropertyType = Field(serialization_alias="propertyType", description="Hotel property type.")
    stars: int = Field(description="Hotel star rating.")


class CatalogPriceResponse(BaseModel):
    amount: int = Field(description="Price amount.")


class CatalogHotelResponse(BaseModel):
    id: UUID = Field(description="Hotel identifier.")
    details: CatalogHotelDetailsResponse = Field(description="Hotel details.")
    address: CatalogHotelAddressResponse = Field(description="Hotel address.")
    classification: CatalogHotelClassificationResponse = Field(description="Hotel classification.")
    created_at: datetime = Field(serialization_alias="createdAt", description="Creation timestamp.")
    updated_at: datetime = Field(serialization_alias="updatedAt", description="Last update timestamp.")


class CatalogHotelListResponse(BaseModel):
    items: list[CatalogHotelResponse] = Field(description="Hotels page.")
    total: int = Field(description="Total number of hotels.")
    limit: int = Field(description="Page size.")
    offset: int = Field(description="Page offset.")


class CatalogHotelMapMarkerResponse(BaseModel):
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    name: str = Field(description="Hotel name.")
    stars: int = Field(description="Hotel star rating.")
    latitude: float = Field(description="Latitude.")
    longitude: float = Field(description="Longitude.")


class CatalogHotelMapResponse(BaseModel):
    items: list[CatalogHotelMapMarkerResponse] = Field(description="Hotel map markers.")


class CatalogRoomMapMarkerResponse(BaseModel):
    room_id: UUID = Field(serialization_alias="roomId", description="Room identifier.")
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    latitude: float = Field(description="Latitude.")
    longitude: float = Field(description="Longitude.")
    price: int = Field(description="Nightly room price.")


class CatalogRoomMapResponse(BaseModel):
    items: list[CatalogRoomMapMarkerResponse] = Field(description="Room map markers.")


class CatalogRoomDetailsResponse(BaseModel):
    name: str = Field(description="Room name.")
    description: str = Field(description="Room description.")


class CatalogRoomSpecificationResponse(BaseModel):
    category: RoomCategory = Field(description="Room category.")
    capacity: int = Field(description="Room capacity.")
    area: float = Field(description="Room area.")


class CatalogRoomResponse(BaseModel):
    id: UUID = Field(description="Room identifier.")
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    details: CatalogRoomDetailsResponse = Field(description="Room details.")
    specification: CatalogRoomSpecificationResponse = Field(description="Room specification.")
    price: CatalogPriceResponse = Field(description="Room price.")
    created_at: datetime = Field(serialization_alias="createdAt", description="Creation timestamp.")
    updated_at: datetime = Field(serialization_alias="updatedAt", description="Last update timestamp.")


class CatalogRoomListResponse(BaseModel):
    items: list[CatalogRoomResponse] = Field(description="Rooms page.")
    total: int = Field(description="Total number of rooms.")
    limit: int = Field(description="Page size.")
    offset: int = Field(description="Page offset.")
