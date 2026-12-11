from dataclasses import dataclass

from innstack import (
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
from innstack.modules.bookings.domain.booking.booking_factory import BookingFactory
from innstack.modules.bookings.domain.booking.booking_repository import BookingRepository
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingGuest, BookingReservation


@dataclass(slots=True, frozen=True)
class CreateBookingCommand(UseCase[BookingSummary]):
    reservation: BookingReservation
    guests: list[BookingGuest]


class CreateBookingHandler(UseCaseHandler[CreateBookingCommand, BookingSummary]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        booking_factory: BookingFactory,
        booking_repository: BookingRepository,
        booking_reader: BookingReader,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._booking_factory = booking_factory
        self._booking_repository = booking_repository
        self._booking_reader = booking_reader
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: CreateBookingCommand) -> BookingSummary:
        account_id = self._identity_provider.get_principal().account_id

        booking = await self._booking_factory.create(
            account_id=account_id, reservation=request.reservation, guests=request.guests
        )
        await self._booking_repository.save(booking=booking)
        for notification in booking.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._booking_reader.find_by_id(booking_id=booking.id)
        if summary is None:
            message = f"Booking '{booking.id}' not found after creation"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
