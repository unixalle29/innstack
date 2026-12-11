from dataclasses import dataclass, field

from innstack import PageRequest, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.favorites.application.models.favorite_summary import (
    FavoriteFilters,
    Favorites,
)
from innstack.modules.favorites.application.protocols.favorite_reader import FavoriteReader


@dataclass(slots=True, frozen=True)
class GetFavoritesQuery(UseCase[Favorites]):
    filters: FavoriteFilters = field(default_factory=FavoriteFilters)
    pagination: PageRequest = field(default_factory=PageRequest)


class GetFavoritesHandler(UseCaseHandler[GetFavoritesQuery, Favorites]):
    def __init__(self, identity_provider: PrincipalProvider, favorite_reader: FavoriteReader) -> None:
        self._identity_provider = identity_provider
        self._favorite_reader = favorite_reader

    async def execute(self, request: GetFavoritesQuery) -> Favorites:
        account_id = self._identity_provider.get_principal().account_id
        return await self._favorite_reader.list_by_account_id(
            account_id=account_id, filters=request.filters, pagination=request.pagination
        )
