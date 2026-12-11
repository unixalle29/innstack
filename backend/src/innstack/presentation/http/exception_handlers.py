from typing import TYPE_CHECKING, Final, cast

if TYPE_CHECKING:
    from starlette.types import ExceptionHandler

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.status import (
    HTTP_401_UNAUTHORIZED,
    HTTP_402_PAYMENT_REQUIRED,
    HTTP_403_FORBIDDEN,
    HTTP_404_NOT_FOUND,
    HTTP_405_METHOD_NOT_ALLOWED,
    HTTP_409_CONFLICT,
    HTTP_410_GONE,
    HTTP_422_UNPROCESSABLE_CONTENT,
    HTTP_500_INTERNAL_SERVER_ERROR,
)

from innstack import BusinessError, FailureKind
from innstack.presentation.http.api_responses import FailureDetails, FailureResponse, ValidationFailure

ERROR_MAP: Final[dict[FailureKind, int]] = {
    FailureKind.BUSINESS_ERROR: HTTP_500_INTERNAL_SERVER_ERROR,
    FailureKind.UNAUTHENTICATED: HTTP_401_UNAUTHORIZED,
    FailureKind.NOT_FOUND: HTTP_404_NOT_FOUND,
    FailureKind.ALREADY_EXISTS: HTTP_409_CONFLICT,
    FailureKind.CONFLICT: HTTP_409_CONFLICT,
    FailureKind.VALIDATION_ERROR: HTTP_422_UNPROCESSABLE_CONTENT,
    FailureKind.FORBIDDEN: HTTP_403_FORBIDDEN,
    FailureKind.PAYMENT_REQUIRED: HTTP_402_PAYMENT_REQUIRED,
    FailureKind.GONE: HTTP_410_GONE,
}


def parse_pydantic_validation_error(exc: RequestValidationError) -> list[ValidationFailure]:
    errors: list[ValidationFailure] = []
    for err in exc.errors():
        field_path = " -> ".join(str(loc) for loc in err["loc"])
        errors.append(ValidationFailure(field=field_path, message=err["msg"], errorType=err["type"]))
    return errors


async def business_error_handler(request: Request, exc: BusinessError) -> JSONResponse:
    status = ERROR_MAP.get(exc.error_type, HTTP_500_INTERNAL_SERVER_ERROR)
    error_data = FailureDetails(title="Application error occured", data=exc.error_message)
    error = FailureResponse(status=status, error=error_data, path=request.url.path)
    return JSONResponse(content=error.model_dump(by_alias=True), status_code=status)


async def request_validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    invalid_fields = parse_pydantic_validation_error(exc=exc)
    error_data = FailureDetails(title="Validation error occured", data=invalid_fields)
    error = FailureResponse(status=HTTP_422_UNPROCESSABLE_CONTENT, error=error_data, path=request.url.path)
    return JSONResponse(content=error.model_dump(by_alias=True), status_code=HTTP_422_UNPROCESSABLE_CONTENT)


def _allowed_methods_for_path(request: Request) -> set[str]:
    allowed: set[str] = set()
    for route in request.app.routes:
        path_regex = getattr(route, "path_regex", None)
        if path_regex is not None and path_regex.match(request.url.path):
            allowed.update(getattr(route, "methods", None) or ())
    return allowed


async def http_error_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    headers = dict(exc.headers or {})
    if exc.status_code == HTTP_405_METHOD_NOT_ALLOWED:
        allowed_methods = _allowed_methods_for_path(request)
        if allowed_methods:
            headers["Allow"] = ", ".join(sorted(allowed_methods))

    error_data = FailureDetails(title="HTTP error occured", data=exc.detail)
    error = FailureResponse(status=exc.status_code, error=error_data, path=request.url.path)
    return JSONResponse(content=error.model_dump(by_alias=True), status_code=exc.status_code, headers=headers or None)


async def unexpected_failure_handler(request: Request, exc: Exception) -> JSONResponse:
    error_data = FailureDetails(title="Unexpected error occured", data="Internal server error")
    error = FailureResponse(status=HTTP_500_INTERNAL_SERVER_ERROR, error=error_data, path=request.url.path)
    return JSONResponse(content=error.model_dump(by_alias=True), status_code=HTTP_500_INTERNAL_SERVER_ERROR)


def register_http_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, cast("ExceptionHandler", request_validation_error_handler))
    app.add_exception_handler(BusinessError, cast("ExceptionHandler", business_error_handler))
    app.add_exception_handler(StarletteHTTPException, cast("ExceptionHandler", http_error_handler))
    app.add_exception_handler(Exception, cast("ExceptionHandler", unexpected_failure_handler))
