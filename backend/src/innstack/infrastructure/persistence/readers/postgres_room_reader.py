from typing import Any
from uuid import UUID

from sqlalchemy import Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.elements import ColumnElement
from sqlalchemy.sql.operators import eq

from innstack import Money, PageRequest, SortDirection
from innstack.infrastructure.persistence.database_schema import HOTELS_TABLE, ROOMS_TABLE
from innstack.modules.catalog.application.models.room_map import RoomMapMarker, RoomMapMarkers
from innstack.modules.catalog.application.models.room_summary import RoomFilters, Rooms, RoomSummary
from innstack.modules.catalog.application.protocols.room_reader import RoomReader
from innstack.modules.catalog.domain.room.room_value_objects import (
    RoomCategory,
    RoomDetails,
    RoomSpecification,
)


class PostgresRoomReader(RoomReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _to_summary(self, row: Row[Any]) -> RoomSummary:
        return RoomSummary(
            id=row.id,
            hotel_id=row.hotel_id,
            details=RoomDetails(name=row.name, description=row.description),
            specification=RoomSpecification(
                category=RoomCategory(row.category),
                capacity=row.capacity,
                area=row.area,
            ),
            price=Money(amount=row.price_amount),
            created_at=row.created_at,
            updated_at=row.updated_at,
        )

    async def find_by_id(self, room_id: UUID) -> RoomSummary | None:
        stmt = select(ROOMS_TABLE).where(eq(ROOMS_TABLE.c.id, room_id))
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    def _conditions(self, filters: RoomFilters) -> list[ColumnElement[bool]]:
        conditions: list[ColumnElement[bool]] = []
        if filters.hotel_id:
            conditions.append(eq(ROOMS_TABLE.c.hotel_id, filters.hotel_id))
        if filters.city:
            conditions.append(func.lower(HOTELS_TABLE.c.city) == filters.city.lower())
        if filters.guests:
            conditions.append(ROOMS_TABLE.c.capacity >= filters.guests)
        if filters.max_price:
            conditions.append(ROOMS_TABLE.c.price_amount <= filters.max_price.amount)
        if filters.categories:
            conditions.append(ROOMS_TABLE.c.category.in_(filters.categories))
        if filters.stars:
            conditions.append(HOTELS_TABLE.c.stars.in_(filters.stars))
        if filters.property_types:
            conditions.append(HOTELS_TABLE.c.property_type.in_(filters.property_types))
        if filters.min_area is not None:
            conditions.append(ROOMS_TABLE.c.area >= filters.min_area)
        if filters.max_area is not None:
            conditions.append(ROOMS_TABLE.c.area <= filters.max_area)
        if filters.excluded_room_ids:
            conditions.append(ROOMS_TABLE.c.id.not_in(filters.excluded_room_ids))
        return conditions

    async def list_map(self, filters: RoomFilters) -> RoomMapMarkers:
        join = eq(ROOMS_TABLE.c.hotel_id, HOTELS_TABLE.c.id)
        stmt = select(ROOMS_TABLE, HOTELS_TABLE.c.latitude, HOTELS_TABLE.c.longitude).join(HOTELS_TABLE, join)
        stmt = stmt.where(*self._conditions(filters))

        rows = (await self._session.execute(stmt)).all()
        items = tuple(
            RoomMapMarker(
                room_id=row.id,
                hotel_id=row.hotel_id,
                latitude=row.latitude,
                longitude=row.longitude,
                price=row.price_amount,
            )
            for row in rows
        )
        return RoomMapMarkers(items=items)

    async def list_all(self, filters: RoomFilters, pagination: PageRequest) -> Rooms:
        join = eq(ROOMS_TABLE.c.hotel_id, HOTELS_TABLE.c.id)
        stmt = select(ROOMS_TABLE).join(HOTELS_TABLE, join)
        count_stmt = select(func.count()).select_from(ROOMS_TABLE).join(HOTELS_TABLE, join)

        conditions = self._conditions(filters)

        stmt = stmt.where(*conditions)
        count_stmt = count_stmt.where(*conditions)

        if filters.sort is SortDirection.ASC:
            stmt = stmt.order_by(ROOMS_TABLE.c.price_amount.asc())
        else:
            stmt = stmt.order_by(ROOMS_TABLE.c.price_amount.desc())

        stmt = stmt.offset(pagination.offset).limit(pagination.limit)
        rows = (await self._session.execute(stmt)).all()
        total = (await self._session.execute(count_stmt)).scalar_one()
        return Rooms(items=tuple(self._to_summary(row) for row in rows), total=total)
