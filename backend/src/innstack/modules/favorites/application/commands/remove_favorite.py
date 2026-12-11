from dataclasses import dataclass
from uuid import UUID

from innstack import (
    BusinessError,
    DomainEventPublisher,
    FailureKind,
    PrincipalProvider,
    UnitOfWork,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.favorites.domain.favorite.favorite_repository import FavoriteRepository


@dataclass(slots=True, frozen=True)
class RemoveFavoriteCommand(UseCase[None]):
    room_id: UUID


class RemoveFavoriteHandler(UseCaseHandler[RemoveFavoriteCommand, None]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        favorite_repository: FavoriteRepository,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._favorite_repository = favorite_repository
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: RemoveFavoriteCommand) -> None:
        account_id = self._identity_provider.get_principal().account_id
        favorite = await self._favorite_repository.find_by_account_and_room(
            account_id=account_id, room_id=request.room_id
        )
        if favorite is None:
            message = f"Favorite for room '{request.room_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        favorite.remove()
        await self._favorite_repository.delete(favorite=favorite)
        for notification in favorite.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()
