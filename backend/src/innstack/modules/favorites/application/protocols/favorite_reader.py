from abc import ABC, abstractmethod
from uuid import UUID

from innstack import PageRequest
from innstack.modules.favorites.application.models.favorite_summary import (
    FavoriteFilters,
    Favorites,
    FavoriteSummary,
)


class FavoriteReader(ABC):
    @abstractmethod
    async def list_by_account_id(
        self, account_id: UUID, filters: FavoriteFilters, pagination: PageRequest
    ) -> Favorites: ...
    @abstractmethod
    async def find_by_id(self, account_id: UUID, favorite_id: UUID) -> FavoriteSummary | None: ...
    @abstractmethod
    async def find_by_account_and_room(
        self,
        account_id: UUID,
        room_id: UUID,
    ) -> FavoriteSummary | None: ...
