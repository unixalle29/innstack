from dishka import Provider, Scope, WithParents, provide, provide_all

from innstack.infrastructure.catalog_booking_factory import CatalogBookingFactory
from innstack.infrastructure.persistence.readers.postgres_analytics_reader import PostgresAnalyticsReader
from innstack.infrastructure.persistence.readers.postgres_booking_reader import PostgresBookingReader
from innstack.infrastructure.persistence.repositories.postgres_booking_repository import (
    PostgresBookingRepository,
)
from innstack.modules.bookings.domain.booking.booking_factory import BookingFactory
from innstack.modules.bookings.domain.booking.booking_repository import BookingRepository
from innstack.modules.catalog.application.protocols.room_reader import RoomReader


class HttpBookingsModuleProvider(Provider):
    sql_readers = provide_all(
        WithParents[PostgresBookingReader],
        WithParents[PostgresAnalyticsReader],
        scope=Scope.REQUEST,
    )
    sql_repositories = provide_all(WithParents[PostgresBookingRepository], scope=Scope.REQUEST)

    @provide(scope=Scope.REQUEST, provides=BookingFactory)
    def booking_factory(
        self,
        room_reader: RoomReader,
        booking_repository: BookingRepository,
    ) -> BookingFactory:
        return CatalogBookingFactory(room_reader=room_reader, booking_repository=booking_repository)
