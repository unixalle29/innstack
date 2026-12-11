from typing import Any
from uuid import UUID

from sqlalchemy import Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.operators import eq

from innstack import PageRequest
from innstack.infrastructure.persistence.database_schema import HOTELS_TABLE
from innstack.modules.catalog.application.models.hotel_map import HotelMapMarker, HotelMapMarkers
from innstack.modules.catalog.application.models.hotel_summary import Hotels, HotelSummary
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader
from innstack.modules.catalog.domain.hotel.hotel_value_objects import (
    HotelAddress,
    HotelClassification,
    HotelDetails,
    PropertyType,
)


class PostgresHotelReader(HotelReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _to_summary(self, row: Row[Any]) -> HotelSummary:
        return HotelSummary(
            id=row.id,
            details=HotelDetails(name=row.name, description=row.description),
            address=HotelAddress(
                city=row.city,
                street=row.street,
                building=row.building,
                latitude=row.latitude,
                longitude=row.longitude,
            ),
            classification=HotelClassification(
                property_type=PropertyType(row.property_type),
                stars=row.stars,
            ),
            created_at=row.created_at,
            updated_at=row.updated_at,
        )

    async def find_by_id(self, hotel_id: UUID) -> HotelSummary | None:
        stmt = select(HOTELS_TABLE).where(eq(HOTELS_TABLE.c.id, hotel_id))
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    async def list_all(self, pagination: PageRequest) -> Hotels:
        stmt = select(HOTELS_TABLE)
        count_stmt = select(func.count()).select_from(HOTELS_TABLE)

        stmt = stmt.order_by(HOTELS_TABLE.c.created_at.desc(), HOTELS_TABLE.c.id.asc())
        stmt = stmt.offset(pagination.offset).limit(pagination.limit)
        rows = (await self._session.execute(stmt)).all()
        total = (await self._session.execute(count_stmt)).scalar_one()
        return Hotels(items=tuple(self._to_summary(row) for row in rows), total=total)

    async def list_map(self) -> HotelMapMarkers:
        stmt = select(
            HOTELS_TABLE.c.id,
            HOTELS_TABLE.c.name,
            HOTELS_TABLE.c.stars,
            HOTELS_TABLE.c.latitude,
            HOTELS_TABLE.c.longitude,
        ).order_by(HOTELS_TABLE.c.name.asc())
        rows = (await self._session.execute(stmt)).all()
        items = tuple(
            HotelMapMarker(
                hotel_id=row.id,
                name=row.name,
                stars=row.stars,
                latitude=row.latitude,
                longitude=row.longitude,
            )
            for row in rows
        )
        return HotelMapMarkers(items=items)
