from typing import Final

from innstack.presentation.http.openapi_responses import (
    FORBIDDEN_RESPONSES,
    UNAUTHENTICATED_RESPONSES,
    VALIDATION_RESPONSES,
    ResponseSpec,
    combine_responses,
)

ANALYTICS_READ_RESPONSES: Final[ResponseSpec] = combine_responses(
    UNAUTHENTICATED_RESPONSES,
    FORBIDDEN_RESPONSES,
    VALIDATION_RESPONSES,
)
