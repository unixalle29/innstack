from dataclasses import dataclass
from datetime import datetime, timezone
from uuid import UUID

from innstack import (
    AccountRole,
    BusinessError,
    DomainEventPublisher,
    FailureKind,
    PrincipalProvider,
    UnitOfWork,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.bookings.application.models.booking_summary import BookingSummary
from innstack.modules.bookings.application.protocols.booking_reader import BookingReader
from innstack.modules.bookings.domain.booking.booking_repository import BookingRepository
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus


@dataclass(slots=True, frozen=True)
class CompleteBookingCommand(UseCase[BookingSummary]):
    booking_id: UUID


class CompleteBookingHandler(UseCaseHandler[CompleteBookingCommand, BookingSummary]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        booking_repository: BookingRepository,
        booking_reader: BookingReader,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._booking_repository = booking_repository
        self._booking_reader = booking_reader
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: CompleteBookingCommand) -> BookingSummary:
        principal = self._identity_provider.get_principal()
        booking = await self._booking_repository.find_by_id(booking_id=request.booking_id)
        if booking is None or (principal.role is not AccountRole.ADMIN and booking.account_id != principal.account_id):
            message = f"Booking '{request.booking_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        if booking.status is not BookingStatus.CONFIRMED:
            message = f"Booking '{request.booking_id}' cannot be completed in status '{booking.status.value}'"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        if booking.reservation.check_out > datetime.now(tz=timezone.utc).date():
            message = f"Booking '{request.booking_id}' cannot be completed before check-out date"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        booking.change_status(status=BookingStatus.COMPLETED)
        await self._booking_repository.save(booking=booking)
        for notification in booking.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._booking_reader.find_by_id(booking_id=booking.id)
        if summary is None:
            message = f"Booking '{booking.id}' not found after completion"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
