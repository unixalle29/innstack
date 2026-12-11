from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field

from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus


class BookingReservationResponse(BaseModel):
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    room_id: UUID = Field(serialization_alias="roomId", description="Room identifier.")
    check_in: date = Field(serialization_alias="checkIn", description="Check-in date.")
    check_out: date = Field(serialization_alias="checkOut", description="Check-out date.")


class BookingGuestResponse(BaseModel):
    last_name: str = Field(serialization_alias="lastName", description="Guest last name.")
    first_name: str = Field(serialization_alias="firstName", description="Guest first name.")
    middle_name: str = Field(serialization_alias="middleName", description="Guest middle name.")
    phone: str = Field(description="Guest phone number.")
    age: int = Field(description="Guest age.")


class BookingPriceResponse(BaseModel):
    amount: int = Field(description="Total booking amount.")


class BookingResponse(BaseModel):
    id: UUID = Field(description="Booking identifier.")
    account_id: UUID = Field(serialization_alias="accountId", description="Account identifier.")
    reservation: BookingReservationResponse = Field(description="Reservation details.")
    guests: list[BookingGuestResponse] = Field(description="Booking guests.")
    total: BookingPriceResponse = Field(description="Booking total.")
    status: BookingStatus = Field(description="Booking status.")
    created_at: datetime = Field(serialization_alias="createdAt", description="Creation timestamp.")
    updated_at: datetime = Field(serialization_alias="updatedAt", description="Last update timestamp.")


class BookingListResponse(BaseModel):
    items: list[BookingResponse] = Field(description="Bookings page.")
    total: int = Field(description="Total number of bookings.")
    limit: int = Field(description="Page size.")
    offset: int = Field(description="Page offset.")


class OccupiedRoomIdsResponse(BaseModel):
    room_ids: list[UUID] = Field(serialization_alias="roomIds", description="Occupied room identifiers.")
