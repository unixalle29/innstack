from dataclasses import dataclass
from uuid import UUID

from innstack import (
    AccountRole,
    BusinessError,
    DomainEventPublisher,
    FailureKind,
    Money,
    PrincipalProvider,
    UnitOfWork,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.catalog.application.models.room_summary import RoomSummary
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader
from innstack.modules.catalog.application.protocols.room_reader import RoomReader
from innstack.modules.catalog.domain.room.room import Room
from innstack.modules.catalog.domain.room.room_repository import RoomRepository
from innstack.modules.catalog.domain.room.room_value_objects import RoomDetails, RoomSpecification


@dataclass(slots=True, frozen=True)
class CreateRoomCommand(UseCase[RoomSummary]):
    hotel_id: UUID
    details: RoomDetails
    specification: RoomSpecification
    price: Money


class CreateRoomHandler(UseCaseHandler[CreateRoomCommand, RoomSummary]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        hotel_reader: HotelReader,
        room_repository: RoomRepository,
        room_reader: RoomReader,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._hotel_reader = hotel_reader
        self._room_repository = room_repository
        self._room_reader = room_reader
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: CreateRoomCommand) -> RoomSummary:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        hotel = await self._hotel_reader.find_by_id(hotel_id=request.hotel_id)
        if hotel is None:
            message = f"Hotel '{request.hotel_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        room = Room.create(
            hotel_id=request.hotel_id,
            details=request.details,
            specification=request.specification,
            price=request.price,
        )
        await self._room_repository.save(room=room)
        for notification in room.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._room_reader.find_by_id(room_id=room.id)
        if summary is None:
            message = f"Room '{room.id}' not found after creation"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
