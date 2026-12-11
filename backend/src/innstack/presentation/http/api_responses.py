from datetime import datetime, timezone
from typing import Generic, TypeVar
from uuid import uuid4

from pydantic import BaseModel, Field

TResult = TypeVar("TResult")
TError = TypeVar("TError")


class ValidationFailure(BaseModel):
    field: str = Field(
        default="",
        description="Path to the invalid request field.",
        examples=["body.email"],
    )
    message: str = Field(
        default="",
        description="Human-readable validation message.",
        examples=["Email address format is invalid"],
    )
    error_type: str = Field(
        default="",
        alias="errorType",
        description="Machine-readable validation error type.",
        examples=["value_error"],
    )


class SuccessResponse(BaseModel, Generic[TResult]):
    status: int = Field(default=200, description="HTTP status code.")
    result: TResult | None = Field(default=None, description="Successful response payload.")
    path: str = Field(default="/", description="Request path.")
    trace_id: str = Field(
        default_factory=lambda: str(uuid4()),
        alias="traceId",
        description="Unique identifier of this response.",
        examples=["3fa85f64-5717-4562-b3fc-2c963f66afa6"],
    )
    timestamp: str = Field(
        default_factory=lambda: datetime.now(tz=timezone.utc).isoformat(),
        description="ISO-8601 UTC response timestamp.",
        examples=["2026-11-15T12:00:00+00:00"],
    )


class FailureDetails(BaseModel, Generic[TError]):
    title: str = Field(
        default="Unknown error occurred",
        description="Short error title.",
        examples=["Application error occured"],
    )
    data: TError | None = Field(default=None, description="Error details or validation failures.")


class FailureResponse(BaseModel, Generic[TError]):
    status: int = Field(default=500, description="HTTP status code.")
    error: FailureDetails[TError] = Field(default_factory=FailureDetails, description="Error details.")
    path: str = Field(default="/", description="Request path.")
    trace_id: str = Field(
        default_factory=lambda: str(uuid4()),
        alias="traceId",
        description="Unique identifier of this response.",
        examples=["3fa85f64-5717-4562-b3fc-2c963f66afa6"],
    )
    timestamp: str = Field(
        default_factory=lambda: datetime.now(tz=timezone.utc).isoformat(),
        description="ISO-8601 UTC response timestamp.",
        examples=["2026-11-15T12:00:00+00:00"],
    )


class ErrorResponse(FailureResponse[str]): ...


class ValidationErrorResponse(FailureResponse[list[ValidationFailure]]):
    status: int = Field(default=422, description="HTTP status code.", examples=[422])
    error: FailureDetails[list[ValidationFailure]] = Field(
        default_factory=FailureDetails,
        description="Validation error details.",
        examples=[
            {
                "title": "Validation error occured",
                "data": [
                    {
                        "field": "body.email",
                        "message": "Email address format is invalid",
                        "errorType": "value_error",
                    }
                ],
            }
        ],
    )
