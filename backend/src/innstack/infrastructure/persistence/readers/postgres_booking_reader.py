from datetime import date
from typing import Any
from uuid import UUID

from sqlalchemy import Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.operators import eq

from innstack import Money, PageRequest, SortDirection
from innstack.infrastructure.persistence.database_schema import BOOKINGS_TABLE
from innstack.modules.bookings.application.models.booking_summary import (
    AllBookingFilters,
    BookingFilters,
    Bookings,
    BookingSummary,
)
from innstack.modules.bookings.application.models.occupied_room_ids import OccupiedRoomIds
from innstack.modules.bookings.application.protocols.booking_reader import BookingReader
from innstack.modules.bookings.domain.booking.booking_value_objects import (
    BookingReservation,
    BookingStatus,
)


class PostgresBookingReader(BookingReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _to_summary(self, row: Row[Any]) -> BookingSummary:
        return BookingSummary(
            id=row.id,
            account_id=row.account_id,
            reservation=BookingReservation(
                hotel_id=row.hotel_id,
                room_id=row.room_id,
                check_in=row.check_in,
                check_out=row.check_out,
            ),
            guests=tuple(row.guests),
            total=Money(amount=row.total_amount),
            status=BookingStatus(row.status),
            created_at=row.created_at,
            updated_at=row.updated_at,
        )

    async def find_by_id(self, booking_id: UUID) -> BookingSummary | None:
        stmt = select(BOOKINGS_TABLE).where(eq(BOOKINGS_TABLE.c.id, booking_id))
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    async def list_occupied_room_ids(self, check_in: date, check_out: date) -> OccupiedRoomIds:
        stmt = (
            select(BOOKINGS_TABLE.c.room_id)
            .where(
                BOOKINGS_TABLE.c.status.in_((BookingStatus.PENDING, BookingStatus.CONFIRMED)),
                BOOKINGS_TABLE.c.check_in < check_out,
                BOOKINGS_TABLE.c.check_out > check_in,
            )
            .distinct()
            .order_by(BOOKINGS_TABLE.c.room_id)
        )
        room_ids = (await self._session.execute(stmt)).scalars().all()
        return OccupiedRoomIds(room_ids=tuple(room_ids))

    def _common_conditions(self, filters: BookingFilters | AllBookingFilters) -> list[Any]:
        conditions = []
        if filters.hotel_id is not None:
            conditions.append(eq(BOOKINGS_TABLE.c.hotel_id, filters.hotel_id))
        if filters.room_id is not None:
            conditions.append(eq(BOOKINGS_TABLE.c.room_id, filters.room_id))
        if filters.status is not None:
            conditions.append(eq(BOOKINGS_TABLE.c.status, filters.status))
        if filters.check_in_from is not None:
            conditions.append(BOOKINGS_TABLE.c.check_in >= filters.check_in_from)
        if filters.check_in_to is not None:
            conditions.append(BOOKINGS_TABLE.c.check_in <= filters.check_in_to)
        return conditions

    async def _list(self, conditions: list[Any], sort: SortDirection, pagination: PageRequest) -> Bookings:
        stmt = select(BOOKINGS_TABLE).where(*conditions)
        count_stmt = select(func.count()).select_from(BOOKINGS_TABLE).where(*conditions)

        if sort is SortDirection.ASC:
            stmt = stmt.order_by(BOOKINGS_TABLE.c.check_in.asc(), BOOKINGS_TABLE.c.id.asc())
        else:
            stmt = stmt.order_by(BOOKINGS_TABLE.c.check_in.desc(), BOOKINGS_TABLE.c.id.asc())

        stmt = stmt.offset(pagination.offset).limit(pagination.limit)
        rows = (await self._session.execute(stmt)).all()
        total = (await self._session.execute(count_stmt)).scalar_one()
        return Bookings(items=tuple(self._to_summary(row) for row in rows), total=total)

    async def list_for_account(self, account_id: UUID, filters: BookingFilters, pagination: PageRequest) -> Bookings:
        conditions = [eq(BOOKINGS_TABLE.c.account_id, account_id), *self._common_conditions(filters)]
        return await self._list(conditions=conditions, sort=filters.sort, pagination=pagination)

    async def list_all(self, filters: AllBookingFilters, pagination: PageRequest) -> Bookings:
        conditions = self._common_conditions(filters)
        if filters.account_id is not None:
            conditions.append(eq(BOOKINGS_TABLE.c.account_id, filters.account_id))
        return await self._list(conditions=conditions, sort=filters.sort, pagination=pagination)
