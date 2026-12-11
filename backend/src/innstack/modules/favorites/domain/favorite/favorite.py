from dataclasses import dataclass, field
from uuid import UUID, uuid4

from innstack import AggregateRoot
from innstack.modules.favorites.domain.favorite.favorite_events import FavoriteAdded, FavoriteRemoved


@dataclass(kw_only=True)
class Favorite(AggregateRoot[UUID]):
    id: UUID = field(default_factory=uuid4)
    account_id: UUID
    room_id: UUID

    def remove(self) -> None:
        self.record_domain_event(event=FavoriteRemoved.from_aggregate(self))

    @staticmethod
    def add(*, account_id: UUID, room_id: UUID) -> "Favorite":
        favorite = Favorite(account_id=account_id, room_id=room_id)
        favorite.record_domain_event(event=FavoriteAdded.from_aggregate(favorite))
        return favorite
