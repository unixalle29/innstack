# ruff: noqa: PLR2004
import re
from datetime import date, datetime, timezone

from innstack import BusinessError, FailureKind
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingGuest
from innstack.presentation.http.bookings.booking_requests import CreateBookingRequest

PERSON_NAME_PATTERN = re.compile(r"^[A-Za-z\u0400-\u04FF][A-Za-z\u0400-\u04FF -]{1,49}$")


def _validate_booking_guest(guest: BookingGuest) -> None:
    if not PERSON_NAME_PATTERN.fullmatch(" ".join(guest.last_name.split())):
        message = "Guest last name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not PERSON_NAME_PATTERN.fullmatch(" ".join(guest.first_name.split())):
        message = "Guest first name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not PERSON_NAME_PATTERN.fullmatch(" ".join(guest.middle_name.split())):
        message = "Guest middle name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not guest.phone.strip():
        message = "Guest phone number is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(guest.phone) > 32:
        message = "Guest phone number must not exceed 32 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    phone_digits = re.sub(r"\D", "", guest.phone)
    if not (len(phone_digits) == 10 or (len(phone_digits) == 11 and phone_digits[0] in {"7", "8"})):
        message = "Guest phone number must contain 10 digits or 11 digits with country code"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 18 <= guest.age <= 100:
        message = "Guest age must be between 18 and 100"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_create_booking_request(request: CreateBookingRequest) -> None:
    if request.reservation.check_in >= request.reservation.check_out:
        message = "Check-out date must be after check-in date"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if request.reservation.check_in < datetime.now(tz=timezone.utc).date():
        message = "Check-in date must not be in the past"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not request.guests:
        message = "At least one guest is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    for guest in request.guests:
        _validate_booking_guest(guest=guest)


def validate_occupied_room_ids_request(check_in: date, check_out: date) -> None:
    if check_in >= check_out:
        message = "Check-out date must be after check-in date"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_booking_filters(check_in_from: date | None, check_in_to: date | None) -> None:
    if check_in_from is not None and check_in_to is not None and check_in_from > check_in_to:
        message = "Check-in start date must not be after check-in end date"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)
