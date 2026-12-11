from typing import Any, Final

from innstack.presentation.http.api_responses import ErrorResponse, ValidationErrorResponse

ResponseSpec = dict[int | str, dict[str, Any]]


def combine_responses(*parts: ResponseSpec) -> ResponseSpec:
    combined: ResponseSpec = {}
    for part in parts:
        combined.update(part)
    return combined


UNAUTHENTICATED_RESPONSES: Final[ResponseSpec] = {
    401: {
        "model": ErrorResponse,
        "description": "Authentication is required or the provided credentials are invalid.",
    }
}

FORBIDDEN_RESPONSES: Final[ResponseSpec] = {
    403: {
        "model": ErrorResponse,
        "description": "The account is not active or access to the resource is forbidden.",
    }
}

NOT_FOUND_RESPONSES: Final[ResponseSpec] = {
    404: {
        "model": ErrorResponse,
        "description": "The requested account or resource was not found.",
    }
}

CONFLICT_RESPONSES: Final[ResponseSpec] = {
    409: {
        "model": ErrorResponse,
        "description": "A resource with the same unique field already exists.",
    }
}

VALIDATION_RESPONSES: Final[ResponseSpec] = {
    422: {
        "model": ValidationErrorResponse,
        "description": "The request body or parameters failed validation.",
    }
}

INTERNAL_ERROR_RESPONSES: Final[ResponseSpec] = {
    500: {
        "model": ErrorResponse,
        "description": "Unexpected server or dependency error.",
    }
}
