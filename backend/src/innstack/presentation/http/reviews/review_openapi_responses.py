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

REVIEW_READ_RESPONSES: Final[ResponseSpec] = combine_responses(
    UNAUTHENTICATED_RESPONSES,
    VALIDATION_RESPONSES,
)
REVIEW_WRITE_RESPONSES: Final[ResponseSpec] = combine_responses(
    REVIEW_READ_RESPONSES,
    CONFLICT_RESPONSES,
    FORBIDDEN_RESPONSES,
    NOT_FOUND_RESPONSES,
)
