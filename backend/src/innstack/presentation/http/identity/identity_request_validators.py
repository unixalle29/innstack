# ruff: noqa: PLR2004
import re

from innstack import BusinessError, FailureKind
from innstack.presentation.http.identity.identity_requests import (
    AuthenticateAccountRequest,
    RegisterAccountRequest,
    RenewSessionRequest,
    UpdateAccountProfileRequest,
    UpdatePasswordRequest,
)

USERNAME_PATTERN = re.compile(r"^[a-z0-9_]{3,24}$")
PERSON_NAME_PATTERN = re.compile(r"^[A-Za-z\u0400-\u04FF][A-Za-z\u0400-\u04FF -]{1,49}$")


def validate_register_account_request(request: RegisterAccountRequest) -> None:
    username = request.username.strip().lower()
    if not username:
        message = "Username is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not USERNAME_PATTERN.fullmatch(username):
        message = "Username must contain 3-24 lowercase latin letters, digits or underscores"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not request.password:
        message = "Password is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.password) < 8:
        message = "Password must be at least 8 characters long"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.password.encode("utf-8")) > 72:
        message = "Password must not exceed 72 bytes"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not PERSON_NAME_PATTERN.fullmatch(" ".join(request.profile.last_name.split())):
        message = "Last name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not PERSON_NAME_PATTERN.fullmatch(" ".join(request.profile.first_name.split())):
        message = "First name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not PERSON_NAME_PATTERN.fullmatch(" ".join(request.profile.middle_name.split())):
        message = "Middle name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not request.profile.phone.strip():
        message = "Phone number is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.profile.phone) > 32:
        message = "Phone number must not exceed 32 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    phone_digits = re.sub(r"\D", "", request.profile.phone)
    if not (len(phone_digits) == 10 or (len(phone_digits) == 11 and phone_digits[0] in {"7", "8"})):
        message = "Phone number must contain 10 digits or 11 digits with country code"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 18 <= request.profile.age <= 100:
        message = "Age must be between 18 and 100"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_authenticate_account_request(request: AuthenticateAccountRequest) -> None:
    if not request.username.strip():
        message = "Username is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.username) > 24:
        message = "Username must not exceed 24 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not request.password:
        message = "Password is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.password.encode("utf-8")) > 72:
        message = "Password must not exceed 72 bytes"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_update_account_profile_request(request: UpdateAccountProfileRequest) -> None:
    if not PERSON_NAME_PATTERN.fullmatch(" ".join(request.profile.last_name.split())):
        message = "Last name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not PERSON_NAME_PATTERN.fullmatch(" ".join(request.profile.first_name.split())):
        message = "First name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not PERSON_NAME_PATTERN.fullmatch(" ".join(request.profile.middle_name.split())):
        message = "Middle name must contain 2-50 letters, spaces or hyphens"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not request.profile.phone.strip():
        message = "Phone number is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.profile.phone) > 32:
        message = "Phone number must not exceed 32 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    phone_digits = re.sub(r"\D", "", request.profile.phone)
    if not (len(phone_digits) == 10 or (len(phone_digits) == 11 and phone_digits[0] in {"7", "8"})):
        message = "Phone number must contain 10 digits or 11 digits with country code"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 18 <= request.profile.age <= 100:
        message = "Age must be between 18 and 100"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_update_password_request(request: UpdatePasswordRequest) -> None:
    if not request.old_password:
        message = "Current password is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.old_password.encode("utf-8")) > 72:
        message = "Current password must not exceed 72 bytes"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not request.new_password:
        message = "New password is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.new_password) < 8:
        message = "New password must be at least 8 characters long"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.new_password.encode("utf-8")) > 72:
        message = "New password must not exceed 72 bytes"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_session_renewal_request(request: RenewSessionRequest) -> None:
    if not request.renewal_token:
        message = "Renewal token is required"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)
