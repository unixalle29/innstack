from uuid import UUID

from innstack import BusinessError, FailureKind, Money
from innstack.modules.bookings.domain.booking.booking import Booking
from innstack.modules.bookings.domain.booking.booking_factory import BookingFactory
from innstack.modules.bookings.domain.booking.booking_repository import BookingRepository
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingGuest, BookingReservation
from innstack.modules.catalog.application.protocols.room_reader import RoomReader


class CatalogBookingFactory(BookingFactory):
    def __init__(self, room_reader: RoomReader, booking_repository: BookingRepository) -> None:
        self._room_reader = room_reader
        self._booking_repository = booking_repository

    async def create(self, account_id: UUID, reservation: BookingReservation, guests: list[BookingGuest]) -> Booking:
        room = await self._room_reader.find_by_id(room_id=reservation.room_id)
        if room is None:
            message = f"Room '{reservation.room_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        if room.hotel_id != reservation.hotel_id:
            message = f"Room '{reservation.room_id}' does not belong to hotel '{reservation.hotel_id}'"
            raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

        if len(guests) > room.specification.capacity:
            message = f"Room '{reservation.room_id}' cannot accommodate {len(guests)} guests"
            raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

        is_available = await self._booking_repository.are_dates_available(
            room_id=reservation.room_id, check_in=reservation.check_in, check_out=reservation.check_out
        )
        if not is_available:
            message = f"Room '{reservation.room_id}' is not available for the selected dates"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        nights = (reservation.check_out - reservation.check_in).days
        total = Money(amount=room.price.amount * nights)
        return Booking.create(account_id=account_id, reservation=reservation, guests=guests, total=total)
