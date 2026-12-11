from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql.operators import eq

from innstack.infrastructure.persistence.integrity_errors import raise_integrity_error
from innstack.modules.favorites.domain.favorite.favorite import Favorite
from innstack.modules.favorites.domain.favorite.favorite_repository import FavoriteRepository


class PostgresFavoriteRepository(FavoriteRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, favorite: Favorite) -> None:
        self._session.add(favorite)
        try:
            await self._session.flush()
        except IntegrityError as error:
            raise_integrity_error(error, unique_message=f"Favorite for room '{favorite.room_id}' already exists")

    async def delete(self, favorite: Favorite) -> None:
        await self._session.delete(favorite)
        await self._session.flush()

    async def find_by_id(self, favorite_id: UUID) -> Favorite | None:
        stmt = select(Favorite).where(eq(Favorite.id, favorite_id))  # type: ignore[call-overload]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    async def find_by_account_and_room(self, account_id: UUID, room_id: UUID) -> Favorite | None:
        stmt = select(Favorite).where(
            eq(Favorite.account_id, account_id),  # type: ignore[call-overload, misc]
            eq(Favorite.room_id, room_id),  # type: ignore[call-overload, misc]
        )
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    async def exists_by_account_and_room(self, account_id: UUID, room_id: UUID) -> bool:
        stmt = (
            select(Favorite)
            .where(
                eq(Favorite.account_id, account_id),  # type: ignore[call-overload, misc]
                eq(Favorite.room_id, room_id),  # type: ignore[call-overload, misc]
            )
            .limit(1)
        )
        return (await self._session.execute(stmt)).first() is not None

    async def list_by_account_id(self, account_id: UUID) -> list[Favorite]:
        stmt = select(Favorite).where(eq(Favorite.account_id, account_id))  # type: ignore[call-overload, misc]
        result = (await self._session.execute(stmt)).scalars().all()
        return [self._reconstitute(favorite) for favorite in result]

    def _reconstitute(self, entity: Favorite) -> Favorite:
        object.__setattr__(entity, "domain_events", [])
        return entity
