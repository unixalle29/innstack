from dataclasses import dataclass, field
from datetime import datetime
from uuid import UUID

from innstack import SortDirection


@dataclass(slots=True, frozen=True)
class FavoriteSummary:
    id: UUID
    room_id: UUID
    created_at: datetime


@dataclass(slots=True, frozen=True)
class FavoriteFilters:
    sort: SortDirection = field(default=SortDirection.DESC)


@dataclass(slots=True, frozen=True)
class Favorites:
    items: tuple[FavoriteSummary, ...]
    total: int
