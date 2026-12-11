# ruff: noqa: PLR2004
from innstack import BusinessError, FailureKind
from innstack.presentation.http.catalog.catalog_requests import (
    CreateHotelRequest,
    CreateRoomRequest,
    ReserveCatalogAssetUploadRequest,
    UpdateHotelRequest,
    UpdateRoomRequest,
)

MAX_ASSET_SIZE_BYTES = 10 * 1024 * 1024
ALLOWED_ASSET_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}


def validate_create_hotel_request(request: CreateHotelRequest) -> None:
    if not 2 <= len(request.details.name.strip()) <= 200:
        message = "Hotel name must contain 2-200 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= len(request.details.description.strip()) <= 5000:
        message = "Hotel description must contain 1-5000 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 2 <= len(request.address.city.strip()) <= 100:
        message = "Hotel city must contain 2-100 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= len(request.address.street.strip()) <= 150:
        message = "Hotel street must contain 1-150 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.address.building) > 20:
        message = "Hotel building must not exceed 20 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not -90 <= request.address.latitude <= 90:
        message = "Latitude must be between -90 and 90"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not -180 <= request.address.longitude <= 180:
        message = "Longitude must be between -180 and 180"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= request.classification.stars <= 5:
        message = "Hotel stars must be between 1 and 5"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_update_hotel_request(request: UpdateHotelRequest) -> None:
    if not 2 <= len(request.details.name.strip()) <= 200:
        message = "Hotel name must contain 2-200 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= len(request.details.description.strip()) <= 5000:
        message = "Hotel description must contain 1-5000 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 2 <= len(request.address.city.strip()) <= 100:
        message = "Hotel city must contain 2-100 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= len(request.address.street.strip()) <= 150:
        message = "Hotel street must contain 1-150 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if len(request.address.building) > 20:
        message = "Hotel building must not exceed 20 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not -90 <= request.address.latitude <= 90:
        message = "Latitude must be between -90 and 90"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not -180 <= request.address.longitude <= 180:
        message = "Longitude must be between -180 and 180"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= request.classification.stars <= 5:
        message = "Hotel stars must be between 1 and 5"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_create_room_request(request: CreateRoomRequest) -> None:
    if not 2 <= len(request.details.name.strip()) <= 160:
        message = "Room name must contain 2-160 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= len(request.details.description.strip()) <= 3000:
        message = "Room description must contain 1-3000 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= request.specification.capacity <= 20:
        message = "Room capacity must be between 1 and 20"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 0 < request.specification.area <= 1000:
        message = "Room area must be greater than 0 and not exceed 1000"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 0 <= request.price.amount <= 100_000_000:
        message = "Room price must be between 0 and 100000000"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_update_room_request(request: UpdateRoomRequest) -> None:
    if not 2 <= len(request.details.name.strip()) <= 160:
        message = "Room name must contain 2-160 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= len(request.details.description.strip()) <= 3000:
        message = "Room description must contain 1-3000 characters"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 1 <= request.specification.capacity <= 20:
        message = "Room capacity must be between 1 and 20"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 0 < request.specification.area <= 1000:
        message = "Room area must be greater than 0 and not exceed 1000"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if not 0 <= request.price.amount <= 100_000_000:
        message = "Room price must be between 0 and 100000000"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_room_filters(stars: tuple[int, ...], min_area: float | None, max_area: float | None) -> None:
    if any(star < 1 or star > 5 for star in stars):
        message = "Stars must be between 1 and 5"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if min_area is not None and max_area is not None and min_area > max_area:
        message = "Minimum area must not exceed maximum area"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)


def validate_reserve_catalog_asset_upload_request(request: ReserveCatalogAssetUploadRequest) -> None:
    if request.file.size_bytes <= 0:
        message = "File size must be greater than 0"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if request.file.size_bytes > MAX_ASSET_SIZE_BYTES:
        message = f"File size must not exceed {MAX_ASSET_SIZE_BYTES} bytes"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)

    if request.file.content_type not in ALLOWED_ASSET_CONTENT_TYPES:
        message = "Only JPEG, PNG and WEBP images are allowed"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)
