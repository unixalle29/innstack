from dataclasses import dataclass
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
from innstack.modules.catalog.application.models.hotel_summary import HotelSummary
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader
from innstack.modules.catalog.domain.hotel.hotel_repository import HotelRepository
from innstack.modules.catalog.domain.hotel.hotel_value_objects import (
    HotelAddress,
    HotelClassification,
    HotelDetails,
)


@dataclass(slots=True, frozen=True)
class UpdateHotelCommand(UseCase[HotelSummary]):
    hotel_id: UUID
    details: HotelDetails
    address: HotelAddress
    classification: HotelClassification


class UpdateHotelHandler(UseCaseHandler[UpdateHotelCommand, HotelSummary]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        hotel_repository: HotelRepository,
        hotel_reader: HotelReader,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._hotel_repository = hotel_repository
        self._hotel_reader = hotel_reader
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: UpdateHotelCommand) -> HotelSummary:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        hotel = await self._hotel_repository.find_by_id(hotel_id=request.hotel_id)
        if hotel is None:
            message = f"Hotel '{request.hotel_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        hotel.update_details(details=request.details)
        hotel.update_address(address=request.address)
        hotel.update_classification(classification=request.classification)
        await self._hotel_repository.save(hotel=hotel)
        for notification in hotel.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._hotel_reader.find_by_id(hotel_id=hotel.id)
        if summary is None:
            message = f"Hotel '{hotel.id}' not found after update"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
