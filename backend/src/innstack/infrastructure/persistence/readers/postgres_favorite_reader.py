from typing import Any
from uuid import UUID

from sqlalchemy import Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.operators import eq

from innstack import PageRequest, SortDirection
from innstack.infrastructure.persistence.database_schema import FAVORITES_TABLE
from innstack.modules.favorites.application.models.favorite_summary import (
    FavoriteFilters,
    Favorites,
    FavoriteSummary,
)
from innstack.modules.favorites.application.protocols.favorite_reader import FavoriteReader


class PostgresFavoriteReader(FavoriteReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _to_summary(self, row: Row[Any]) -> FavoriteSummary:
        return FavoriteSummary(
            id=row.id,
            room_id=row.room_id,
            created_at=row.created_at,
        )

    async def find_by_id(self, account_id: UUID, favorite_id: UUID) -> FavoriteSummary | None:
        stmt = select(FAVORITES_TABLE).where(
            eq(FAVORITES_TABLE.c.account_id, account_id),
            eq(FAVORITES_TABLE.c.id, favorite_id),
        )
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    async def find_by_account_and_room(self, account_id: UUID, room_id: UUID) -> FavoriteSummary | None:
        stmt = select(FAVORITES_TABLE).where(
            eq(FAVORITES_TABLE.c.account_id, account_id),
            eq(FAVORITES_TABLE.c.room_id, room_id),
        )
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    async def list_by_account_id(
        self, account_id: UUID, filters: FavoriteFilters, pagination: PageRequest
    ) -> Favorites:
        stmt = select(FAVORITES_TABLE).where(eq(FAVORITES_TABLE.c.account_id, account_id))
        count_stmt = (
            select(func.count()).select_from(FAVORITES_TABLE).where(eq(FAVORITES_TABLE.c.account_id, account_id))
        )

        if filters.sort is SortDirection.ASC:
            stmt = stmt.order_by(FAVORITES_TABLE.c.created_at.asc())
        else:
            stmt = stmt.order_by(FAVORITES_TABLE.c.created_at.desc())

        stmt = stmt.offset(pagination.offset).limit(pagination.limit)
        rows = (await self._session.execute(stmt)).all()
        total = (await self._session.execute(count_stmt)).scalar_one()
        return Favorites(items=tuple(self._to_summary(row) for row in rows), total=total)
