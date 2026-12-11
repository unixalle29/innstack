from dataclasses import dataclass
from uuid import UUID

from innstack import BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.favorites.application.models.favorite_summary import FavoriteSummary
from innstack.modules.favorites.application.protocols.favorite_reader import FavoriteReader


@dataclass(slots=True, frozen=True)
class GetFavoriteQuery(UseCase[FavoriteSummary]):
    favorite_id: UUID


class GetFavoriteHandler(UseCaseHandler[GetFavoriteQuery, FavoriteSummary]):
    def __init__(self, identity_provider: PrincipalProvider, favorite_reader: FavoriteReader) -> None:
        self._identity_provider = identity_provider
        self._favorite_reader = favorite_reader

    async def execute(self, request: GetFavoriteQuery) -> FavoriteSummary:
        account_id = self._identity_provider.get_principal().account_id
        favorite = await self._favorite_reader.find_by_id(account_id=account_id, favorite_id=request.favorite_id)
        if favorite is None:
            message = f"Favorite '{request.favorite_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return favorite
