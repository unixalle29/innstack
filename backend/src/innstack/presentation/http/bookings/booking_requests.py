from pydantic import BaseModel, Field

from innstack.modules.bookings.domain.booking.booking_value_objects import BookingGuest, BookingReservation


class CreateBookingRequest(BaseModel):
    reservation: BookingReservation = Field(description="Reservation details.")
    guests: list[BookingGuest] = Field(description="Booking guests.")
