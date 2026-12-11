from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.operators import eq

from innstack.infrastructure.persistence.integrity_errors import raise_integrity_error
from innstack.modules.bookings.domain.booking.booking import Booking
from innstack.modules.bookings.domain.booking.booking_repository import BookingRepository
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus


class PostgresBookingRepository(BookingRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, booking: Booking) -> None:
        self._session.add(booking)
        try:
            await self._session.flush()
        except IntegrityError as error:
            raise_integrity_error(
                error,
                unique_message=f"Booking '{booking.id}' already exists",
                exclusion_message=(f"Room '{booking.reservation.room_id}' is not available for the selected dates"),
            )

    async def find_by_id(self, booking_id: UUID) -> Booking | None:
        stmt = select(Booking).where(eq(Booking.id, booking_id))  # type: ignore[call-overload]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    async def list_by_account_id(self, account_id: UUID) -> list[Booking]:
        stmt = select(Booking).where(eq(Booking.account_id, account_id))  # type: ignore[call-overload, misc]
        result = (await self._session.execute(stmt)).scalars().all()
        return [self._reconstitute(booking) for booking in result]

    async def are_dates_available(self, room_id: UUID, check_in: date, check_out: date) -> bool:
        stmt = (
            select(Booking)
            .where(
                Booking.reservation.room_id == room_id,  # type: ignore[misc, arg-type]
                Booking.reservation.check_in < check_out,  # type: ignore[misc, arg-type]
                Booking.reservation.check_out > check_in,  # type: ignore[misc, arg-type]
                Booking.status.in_((BookingStatus.PENDING, BookingStatus.CONFIRMED)),  # type: ignore[attr-defined]
            )
            .limit(1)
        )
        return (await self._session.execute(stmt)).scalars().first() is None

    async def exists_completed_stay(
        self,
        account_id: UUID,
        hotel_id: UUID | None = None,
        room_id: UUID | None = None,
    ) -> bool:
        conditions = [
            eq(Booking.account_id, account_id),  # type: ignore[call-overload, misc]
            eq(Booking.status, BookingStatus.COMPLETED),  # type: ignore[call-overload]
        ]
        if hotel_id:
            conditions.append(Booking.reservation.hotel_id == hotel_id)  # type: ignore[misc]
        if room_id:
            conditions.append(Booking.reservation.room_id == room_id)  # type: ignore[misc]

        stmt = select(Booking).where(*conditions).limit(1)
        return (await self._session.execute(stmt)).scalars().first() is not None

    def _reconstitute(self, entity: Booking) -> Booking:
        object.__setattr__(entity, "domain_events", [])
        return entity
