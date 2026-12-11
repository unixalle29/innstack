from sqlalchemy import Date, cast, func, select
from sqlalchemy.dialects.postgresql import array
from sqlalchemy.ext.asyncio import AsyncSession

from innstack import Money
from innstack.infrastructure.persistence.database_schema import BOOKINGS_TABLE, HOTELS_TABLE, ROOMS_TABLE
from innstack.modules.bookings.application.models.analytics_metrics import (
    AnalyticsAdrFilters,
    AnalyticsAdrMetric,
    AnalyticsBookingsFilters,
    AnalyticsBookingsMetric,
    AnalyticsCompletedBookingsFilters,
    AnalyticsCompletedBookingsMetric,
    AnalyticsHotelBookingsFilters,
    AnalyticsHotelBookingsMetric,
    AnalyticsHotelRevenueFilters,
    AnalyticsHotelRevenueMetric,
    AnalyticsLeadTimeBucket,
    AnalyticsLeadTimeFilters,
    AnalyticsNightsFilters,
    AnalyticsNightsMetric,
    AnalyticsRevenueFilters,
    AnalyticsRevenueMetric,
    AnalyticsRoomBookingsFilters,
    AnalyticsRoomBookingsMetric,
    AnalyticsRoomRevenueFilters,
    AnalyticsRoomRevenueMetric,
    AnalyticsStatusFilters,
    AnalyticsStatusMetric,
    LeadTimeRange,
)
from innstack.modules.bookings.application.protocols.analytics_reader import AnalyticsReader
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus

COMPLETED = BookingStatus.COMPLETED


class PostgresAnalyticsReader(AnalyticsReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_monthly_revenue(self, filters: AnalyticsRevenueFilters) -> tuple[AnalyticsRevenueMetric, ...]:
        month = func.date_trunc("month", BOOKINGS_TABLE.c.check_in).label("month")
        stmt = select(
            month,
            func.sum(BOOKINGS_TABLE.c.total_amount).filter(BOOKINGS_TABLE.c.status == COMPLETED).label("revenue"),
        ).where(BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to)
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.room_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.room_id == filters.room_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (await self._session.execute(stmt.group_by(month).order_by(month))).all()
        return tuple(
            AnalyticsRevenueMetric(month=row.month.date(), revenue=Money(amount=int(row.revenue or 0))) for row in rows
        )

    async def list_monthly_bookings(self, filters: AnalyticsBookingsFilters) -> tuple[AnalyticsBookingsMetric, ...]:
        month = func.date_trunc("month", BOOKINGS_TABLE.c.check_in).label("month")
        stmt = select(month, func.count(BOOKINGS_TABLE.c.id).label("bookings")).where(
            BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to
        )
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.room_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.room_id == filters.room_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (await self._session.execute(stmt.group_by(month).order_by(month))).all()
        return tuple(AnalyticsBookingsMetric(month=row.month.date(), bookings=row.bookings) for row in rows)

    async def list_monthly_completed_bookings(
        self, filters: AnalyticsCompletedBookingsFilters
    ) -> tuple[AnalyticsCompletedBookingsMetric, ...]:
        month = func.date_trunc("month", BOOKINGS_TABLE.c.check_in).label("month")
        completed = (
            func.count(BOOKINGS_TABLE.c.id).filter(BOOKINGS_TABLE.c.status == COMPLETED).label("completed_bookings")
        )
        stmt = select(month, completed).where(
            BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to
        )
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.room_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.room_id == filters.room_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (await self._session.execute(stmt.group_by(month).order_by(month))).all()
        return tuple(
            AnalyticsCompletedBookingsMetric(month=row.month.date(), completed_bookings=row.completed_bookings)
            for row in rows
        )

    async def list_monthly_nights(self, filters: AnalyticsNightsFilters) -> tuple[AnalyticsNightsMetric, ...]:
        month = func.date_trunc("month", BOOKINGS_TABLE.c.check_in).label("month")
        nights = (
            func.sum(BOOKINGS_TABLE.c.check_out - BOOKINGS_TABLE.c.check_in)
            .filter(BOOKINGS_TABLE.c.status == COMPLETED)
            .label("nights")
        )
        stmt = select(month, nights).where(
            BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to
        )
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.room_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.room_id == filters.room_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (await self._session.execute(stmt.group_by(month).order_by(month))).all()
        return tuple(AnalyticsNightsMetric(month=row.month.date(), nights=int(row.nights or 0)) for row in rows)

    async def list_monthly_adr(self, filters: AnalyticsAdrFilters) -> tuple[AnalyticsAdrMetric, ...]:
        month = func.date_trunc("month", BOOKINGS_TABLE.c.check_in).label("month")
        revenue = func.sum(BOOKINGS_TABLE.c.total_amount).filter(BOOKINGS_TABLE.c.status == COMPLETED).label("revenue")
        nights = (
            func.sum(BOOKINGS_TABLE.c.check_out - BOOKINGS_TABLE.c.check_in)
            .filter(BOOKINGS_TABLE.c.status == COMPLETED)
            .label("nights")
        )
        stmt = select(month, revenue, nights).where(
            BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to
        )
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.room_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.room_id == filters.room_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (await self._session.execute(stmt.group_by(month).order_by(month))).all()
        return tuple(
            AnalyticsAdrMetric(
                month=row.month.date(),
                adr=Money(amount=round(int(row.revenue or 0) / int(row.nights))) if row.nights else Money(amount=0),
            )
            for row in rows
        )

    async def list_statuses(self, filters: AnalyticsStatusFilters) -> tuple[AnalyticsStatusMetric, ...]:
        stmt = select(
            BOOKINGS_TABLE.c.status,
            func.count(BOOKINGS_TABLE.c.id).label("bookings"),
        ).where(BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to)
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.room_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.room_id == filters.room_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (await self._session.execute(stmt.group_by(BOOKINGS_TABLE.c.status))).all()
        return tuple(AnalyticsStatusMetric(status=BookingStatus(row.status), bookings=row.bookings) for row in rows)

    async def list_top_hotels_revenue(
        self, filters: AnalyticsHotelRevenueFilters
    ) -> tuple[AnalyticsHotelRevenueMetric, ...]:
        revenue = func.sum(BOOKINGS_TABLE.c.total_amount).filter(BOOKINGS_TABLE.c.status == COMPLETED).label("revenue")
        stmt = (
            select(BOOKINGS_TABLE.c.hotel_id, HOTELS_TABLE.c.name, revenue)
            .select_from(BOOKINGS_TABLE.join(HOTELS_TABLE, BOOKINGS_TABLE.c.hotel_id == HOTELS_TABLE.c.id))
            .where(BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to)
        )
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (
            await self._session.execute(
                stmt.group_by(BOOKINGS_TABLE.c.hotel_id, HOTELS_TABLE.c.name).order_by(revenue.desc()).limit(10)
            )
        ).all()
        return tuple(
            AnalyticsHotelRevenueMetric(
                hotel_id=row.hotel_id, hotel_name=row.name, revenue=Money(amount=int(row.revenue or 0))
            )
            for row in rows
        )

    async def list_top_hotels_bookings(
        self, filters: AnalyticsHotelBookingsFilters
    ) -> tuple[AnalyticsHotelBookingsMetric, ...]:
        bookings = func.count(BOOKINGS_TABLE.c.id).label("bookings")
        stmt = (
            select(BOOKINGS_TABLE.c.hotel_id, HOTELS_TABLE.c.name, bookings)
            .select_from(BOOKINGS_TABLE.join(HOTELS_TABLE, BOOKINGS_TABLE.c.hotel_id == HOTELS_TABLE.c.id))
            .where(BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to)
        )
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (
            await self._session.execute(
                stmt.group_by(BOOKINGS_TABLE.c.hotel_id, HOTELS_TABLE.c.name).order_by(bookings.desc()).limit(10)
            )
        ).all()
        return tuple(
            AnalyticsHotelBookingsMetric(hotel_id=row.hotel_id, hotel_name=row.name, bookings=row.bookings)
            for row in rows
        )

    async def list_top_rooms_revenue(
        self, filters: AnalyticsRoomRevenueFilters
    ) -> tuple[AnalyticsRoomRevenueMetric, ...]:
        revenue = func.sum(BOOKINGS_TABLE.c.total_amount).filter(BOOKINGS_TABLE.c.status == COMPLETED).label("revenue")
        stmt = (
            select(BOOKINGS_TABLE.c.hotel_id, BOOKINGS_TABLE.c.room_id, ROOMS_TABLE.c.name, revenue)
            .select_from(BOOKINGS_TABLE.join(ROOMS_TABLE, BOOKINGS_TABLE.c.room_id == ROOMS_TABLE.c.id))
            .where(BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to)
        )
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (
            await self._session.execute(
                stmt.group_by(BOOKINGS_TABLE.c.hotel_id, BOOKINGS_TABLE.c.room_id, ROOMS_TABLE.c.name)
                .having(revenue > 0)
                .order_by(revenue.desc(), ROOMS_TABLE.c.name.asc(), BOOKINGS_TABLE.c.room_id.asc())
                .limit(10)
            )
        ).all()
        return tuple(
            AnalyticsRoomRevenueMetric(row.hotel_id, row.room_id, row.name, Money(amount=int(row.revenue or 0)))
            for row in rows
        )

    async def list_top_rooms_bookings(
        self, filters: AnalyticsRoomBookingsFilters
    ) -> tuple[AnalyticsRoomBookingsMetric, ...]:
        bookings = func.count(BOOKINGS_TABLE.c.id).label("bookings")
        stmt = (
            select(BOOKINGS_TABLE.c.hotel_id, BOOKINGS_TABLE.c.room_id, ROOMS_TABLE.c.name, bookings)
            .select_from(BOOKINGS_TABLE.join(ROOMS_TABLE, BOOKINGS_TABLE.c.room_id == ROOMS_TABLE.c.id))
            .where(BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to)
        )
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (
            await self._session.execute(
                stmt.group_by(BOOKINGS_TABLE.c.hotel_id, BOOKINGS_TABLE.c.room_id, ROOMS_TABLE.c.name)
                .order_by(bookings.desc(), ROOMS_TABLE.c.name.asc(), BOOKINGS_TABLE.c.room_id.asc())
                .limit(10)
            )
        ).all()
        return tuple(AnalyticsRoomBookingsMetric(row.hotel_id, row.room_id, row.name, row.bookings) for row in rows)

    async def list_lead_time(self, filters: AnalyticsLeadTimeFilters) -> tuple[AnalyticsLeadTimeBucket, ...]:
        lead_days = BOOKINGS_TABLE.c.check_in - cast(BOOKINGS_TABLE.c.created_at, Date)
        bucket = func.width_bucket(lead_days, array([4, 8, 15, 31])).label("bucket")
        stmt = select(bucket, func.count(BOOKINGS_TABLE.c.id).label("bookings")).where(
            BOOKINGS_TABLE.c.check_in >= filters.date_from, BOOKINGS_TABLE.c.check_in <= filters.date_to
        )
        if filters.hotel_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.hotel_id == filters.hotel_id)
        if filters.room_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.room_id == filters.room_id)
        if filters.account_id is not None:
            stmt = stmt.where(BOOKINGS_TABLE.c.account_id == filters.account_id)

        rows = (await self._session.execute(stmt.group_by(bucket).order_by(bucket))).all()
        return tuple(AnalyticsLeadTimeBucket(range=LeadTimeRange(row.bucket), bookings=row.bookings) for row in rows)
