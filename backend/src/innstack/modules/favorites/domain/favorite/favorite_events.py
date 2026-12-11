from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from innstack import DomainEvent

if TYPE_CHECKING:
    from innstack.modules.favorites.domain.favorite.favorite import Favorite


@dataclass(slots=True, frozen=True)
class FavoriteAdded(DomainEvent):
    id: UUID
    account_id: UUID
    room_id: UUID

    @staticmethod
    def from_aggregate(favorite: "Favorite") -> "FavoriteAdded":
        return FavoriteAdded(
            id=favorite.id,
            account_id=favorite.account_id,
            room_id=favorite.room_id,
        )


@dataclass(slots=True, frozen=True)
class FavoriteRemoved(DomainEvent):
    id: UUID
    account_id: UUID
    room_id: UUID

    @staticmethod
    def from_aggregate(favorite: "Favorite") -> "FavoriteRemoved":
        return FavoriteRemoved(
            id=favorite.id,
            account_id=favorite.account_id,
            room_id=favorite.room_id,
        )
