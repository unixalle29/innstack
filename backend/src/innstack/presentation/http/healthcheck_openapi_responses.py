from typing import Final

from innstack.presentation.http.openapi_responses import (
    INTERNAL_ERROR_RESPONSES,
    ResponseSpec,
    combine_responses,
)

READINESS_RESPONSES: Final[ResponseSpec] = combine_responses(INTERNAL_ERROR_RESPONSES)
