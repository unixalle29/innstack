from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql.operators import eq

from innstack.modules.catalog.domain.room.room import Room
from innstack.modules.catalog.domain.room.room_repository import RoomRepository


class PostgresRoomRepository(RoomRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, room: Room) -> None:
        self._session.add(room)
        await self._session.flush()

    async def find_by_id(self, room_id: UUID) -> Room | None:
        stmt = select(Room).where(eq(Room.id, room_id))  # type: ignore[call-overload]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    async def find_by_hotel_id(self, hotel_id: UUID) -> list[Room]:
        stmt = select(Room).where(eq(Room.hotel_id, hotel_id))  # type: ignore[call-overload, misc]
        result = (await self._session.execute(stmt)).scalars().all()
        return [self._reconstitute(room) for room in result]

    def _reconstitute(self, entity: Room) -> Room:
        object.__setattr__(entity, "domain_events", [])
        return entity
