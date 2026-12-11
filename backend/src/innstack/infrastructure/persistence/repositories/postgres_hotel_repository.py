from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql.operators import eq

from innstack.modules.catalog.domain.hotel.hotel import Hotel
from innstack.modules.catalog.domain.hotel.hotel_repository import HotelRepository


class PostgresHotelRepository(HotelRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, hotel: Hotel) -> None:
        self._session.add(hotel)
        await self._session.flush()

    async def find_by_id(self, hotel_id: UUID) -> Hotel | None:
        stmt = select(Hotel).where(eq(Hotel.id, hotel_id))  # type: ignore[call-overload]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    def _reconstitute(self, entity: Hotel) -> Hotel:
        object.__setattr__(entity, "domain_events", [])
        return entity
