from dishka import Provider, Scope, WithParents, provide, provide_all

from innstack.infrastructure.account_review_factory import AccountReviewFactory
from innstack.infrastructure.booking_review_stay_acl import BookingReviewStayAcl
from innstack.infrastructure.persistence.readers.postgres_review_reader import PostgresReviewReader
from innstack.infrastructure.persistence.repositories.postgres_review_repository import (
    PostgresReviewRepository,
)
from innstack.modules.bookings.domain.booking.booking_repository import BookingRepository
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader
from innstack.modules.catalog.application.protocols.room_reader import RoomReader
from innstack.modules.identity.application.protocols.account_reader import AccountReader
from innstack.modules.reviews.application.protocols.review_stay_acl import ReviewStayAcl
from innstack.modules.reviews.domain.review.review_factory import ReviewFactory
from innstack.modules.reviews.domain.review.review_repository import ReviewRepository


class HttpReviewsModuleProvider(Provider):
    sql_readers = provide_all(WithParents[PostgresReviewReader], scope=Scope.REQUEST)
    sql_repositories = provide_all(WithParents[PostgresReviewRepository], scope=Scope.REQUEST)

    @provide(scope=Scope.REQUEST, provides=ReviewStayAcl)
    def review_stay_acl(self, booking_repository: BookingRepository) -> ReviewStayAcl:
        return BookingReviewStayAcl(booking_repository=booking_repository)

    @provide(scope=Scope.REQUEST, provides=ReviewFactory)
    def review_factory(
        self,
        account_reader: AccountReader,
        hotel_reader: HotelReader,
        room_reader: RoomReader,
        review_repository: ReviewRepository,
        review_stay_acl: ReviewStayAcl,
    ) -> ReviewFactory:
        return AccountReviewFactory(
            account_reader=account_reader,
            hotel_reader=hotel_reader,
            room_reader=room_reader,
            review_repository=review_repository,
            review_stay_acl=review_stay_acl,
        )
