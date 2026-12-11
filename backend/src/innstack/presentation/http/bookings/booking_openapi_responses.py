from typing import Final

from innstack.presentation.http.openapi_responses import (
    CONFLICT_RESPONSES,
    FORBIDDEN_RESPONSES,
    NOT_FOUND_RESPONSES,
    UNAUTHENTICATED_RESPONSES,
    VALIDATION_RESPONSES,
    ResponseSpec,
    combine_responses,
)

BOOKING_READ_RESPONSES: Final[ResponseSpec] = combine_responses(
    UNAUTHENTICATED_RESPONSES,
    VALIDATION_RESPONSES,
)
BOOKING_ALL_RESPONSES: Final[ResponseSpec] = combine_responses(
    BOOKING_READ_RESPONSES,
    FORBIDDEN_RESPONSES,
)
BOOKING_ITEM_RESPONSES: Final[ResponseSpec] = combine_responses(
    BOOKING_READ_RESPONSES,
    NOT_FOUND_RESPONSES,
)
BOOKING_OCCUPIED_ROOM_IDS_RESPONSES: Final[ResponseSpec] = combine_responses(
    BOOKING_READ_RESPONSES,
)
BOOKING_WRITE_RESPONSES: Final[ResponseSpec] = combine_responses(
    BOOKING_ITEM_RESPONSES,
    CONFLICT_RESPONSES,
    VALIDATION_RESPONSES,
)
