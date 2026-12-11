from datetime import date

from innstack import BusinessError, FailureKind


def validate_analytics_period(date_from: date, date_to: date) -> None:
    if date_from > date_to:
        message = "Analytics start date must not be after end date"
        raise BusinessError(error_message=message, error_type=FailureKind.VALIDATION_ERROR)
