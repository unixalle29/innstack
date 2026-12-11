from sqlalchemy.exc import IntegrityError

from innstack import BusinessError, FailureKind

UNIQUE_VIOLATION_SQLSTATE = "23505"
EXCLUSION_VIOLATION_SQLSTATE = "23P01"


def raise_integrity_error(error: IntegrityError, *, unique_message: str, exclusion_message: str | None = None) -> None:
    sqlstate = getattr(error.orig, "sqlstate", None)
    if sqlstate == UNIQUE_VIOLATION_SQLSTATE:
        raise BusinessError(error_message=unique_message, error_type=FailureKind.ALREADY_EXISTS) from error
    if sqlstate == EXCLUSION_VIOLATION_SQLSTATE and exclusion_message is not None:
        raise BusinessError(error_message=exclusion_message, error_type=FailureKind.CONFLICT) from error

    message = "Database integrity constraint violation"
    raise BusinessError(error_message=message, error_type=FailureKind.BUSINESS_ERROR) from error
