from dataclasses import dataclass, field
from enum import Enum, auto


class FailureKind(str, Enum):
    BUSINESS_ERROR = auto()
    UNAUTHENTICATED = auto()
    NOT_FOUND = auto()
    ALREADY_EXISTS = auto()
    CONFLICT = auto()
    VALIDATION_ERROR = auto()
    FORBIDDEN = auto()
    PAYMENT_REQUIRED = auto()
    GONE = auto()


@dataclass(frozen=True, kw_only=True, slots=True)
class BusinessError(Exception):
    error_message: str = field(default="An error occurred")
    error_type: FailureKind = field(default=FailureKind.BUSINESS_ERROR)
