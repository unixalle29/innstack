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
from innstack.modules.favorites.application.models.favorite_summary import FavoriteSummary
from innstack.modules.favorites.application.protocols.favorite_reader import FavoriteReader
from innstack.modules.favorites.application.protocols.favorite_target_acl import FavoriteTargetAcl
from innstack.modules.favorites.domain.favorite.favorite import Favorite
from innstack.modules.favorites.domain.favorite.favorite_repository import FavoriteRepository


@dataclass(slots=True, frozen=True)
class AddFavoriteCommand(UseCase[FavoriteSummary]):
    room_id: UUID


class AddFavoriteHandler(UseCaseHandler[AddFavoriteCommand, FavoriteSummary]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        favorite_repository: FavoriteRepository,
        favorite_reader: FavoriteReader,
        favorite_target_acl: FavoriteTargetAcl,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._favorite_repository = favorite_repository
        self._favorite_reader = favorite_reader
        self._favorite_target_acl = favorite_target_acl
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: AddFavoriteCommand) -> FavoriteSummary:
        account_id = self._identity_provider.get_principal().account_id

        if not await self._favorite_target_acl.exists(room_id=request.room_id):
            message = f"Room '{request.room_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        if await self._favorite_repository.exists_by_account_and_room(
            account_id=account_id,
            room_id=request.room_id,
        ):
            message = f"Favorite for room '{request.room_id}' already exists"
            raise BusinessError(error_message=message, error_type=FailureKind.ALREADY_EXISTS)

        favorite = Favorite.add(account_id=account_id, room_id=request.room_id)
        await self._favorite_repository.save(favorite=favorite)
        for notification in favorite.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._favorite_reader.find_by_account_and_room(
            account_id=account_id,
            room_id=request.room_id,
        )
        if summary is None:
            message = f"Favorite for room '{request.room_id}' not found after creation"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
