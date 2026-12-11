from typing import Final

from innstack.presentation.http.openapi_responses import (
    CONFLICT_RESPONSES,
    NOT_FOUND_RESPONSES,
    UNAUTHENTICATED_RESPONSES,
    VALIDATION_RESPONSES,
    ResponseSpec,
    combine_responses,
)

FAVORITE_READ_RESPONSES: Final[ResponseSpec] = combine_responses(
    UNAUTHENTICATED_RESPONSES,
    VALIDATION_RESPONSES,
)
FAVORITE_ITEM_RESPONSES: Final[ResponseSpec] = combine_responses(
    FAVORITE_READ_RESPONSES,
    NOT_FOUND_RESPONSES,
)
FAVORITE_WRITE_RESPONSES: Final[ResponseSpec] = combine_responses(
    FAVORITE_ITEM_RESPONSES,
    CONFLICT_RESPONSES,
)
