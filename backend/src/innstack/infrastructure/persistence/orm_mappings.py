from sqlalchemy.orm import composite, registry

from innstack import Money
from innstack.infrastructure.persistence.database_schema import (
    ACCOUNTS_TABLE,
    BOOKINGS_TABLE,
    CATALOG_ASSETS_TABLE,
    DATABASE_SCHEMA,
    FAVORITES_TABLE,
    HOTELS_TABLE,
    REVIEWS_TABLE,
    ROOMS_TABLE,
)
from innstack.infrastructure.persistence.sqla_comparators import (
    BookingReservationComparator,
    ReviewAuthorComparator,
)
from innstack.modules.bookings.domain.booking.booking import Booking
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingReservation
from innstack.modules.catalog.domain.asset.catalog_asset import CatalogAsset
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetFile,
    CatalogAssetTarget,
)
from innstack.modules.catalog.domain.hotel.hotel import Hotel
from innstack.modules.catalog.domain.hotel.hotel_value_objects import (
    HotelAddress,
    HotelClassification,
    HotelDetails,
)
from innstack.modules.catalog.domain.room.room import Room
from innstack.modules.catalog.domain.room.room_value_objects import RoomDetails, RoomSpecification
from innstack.modules.favorites.domain.favorite.favorite import Favorite
from innstack.modules.identity.domain.account.account import Account
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile
from innstack.modules.reviews.domain.review.review import Review
from innstack.modules.reviews.domain.review.review_value_objects import (
    ReviewAuthor,
    ReviewContent,
    ReviewSubject,
)

REGISTRY = registry(metadata=DATABASE_SCHEMA)


def configure_orm_mappings() -> None:
    REGISTRY.map_imperatively(
        Booking,
        BOOKINGS_TABLE,
        properties={
            "reservation": composite(
                BookingReservation,
                BOOKINGS_TABLE.c.hotel_id,
                BOOKINGS_TABLE.c.room_id,
                BOOKINGS_TABLE.c.check_in,
                BOOKINGS_TABLE.c.check_out,
                comparator_factory=BookingReservationComparator,  # type: ignore[arg-type]
            ),
            "total": composite(
                Money,
                BOOKINGS_TABLE.c.total_amount,
            ),
        },
    )
    REGISTRY.map_imperatively(
        CatalogAsset,
        CATALOG_ASSETS_TABLE,
        properties={
            "target": composite(
                CatalogAssetTarget,
                CATALOG_ASSETS_TABLE.c.target_type,
                CATALOG_ASSETS_TABLE.c.target_id,
            ),
            "file": composite(
                CatalogAssetFile,
                CATALOG_ASSETS_TABLE.c.file_name,
                CATALOG_ASSETS_TABLE.c.content_type,
                CATALOG_ASSETS_TABLE.c.size_bytes,
                CATALOG_ASSETS_TABLE.c.checksum_algorithm,
                CATALOG_ASSETS_TABLE.c.checksum_value,
                CATALOG_ASSETS_TABLE.c.storage_key,
            ),
        },
    )
    REGISTRY.map_imperatively(Favorite, FAVORITES_TABLE)
    REGISTRY.map_imperatively(
        Review,
        REVIEWS_TABLE,
        properties={
            "subject": composite(
                ReviewSubject,
                REVIEWS_TABLE.c.target_type,
                REVIEWS_TABLE.c.target_id,
            ),
            "author": composite(
                ReviewAuthor,
                REVIEWS_TABLE.c.account_id,
                REVIEWS_TABLE.c.author_name,
                comparator_factory=ReviewAuthorComparator,  # type: ignore[arg-type]
            ),
            "content": composite(
                ReviewContent,
                REVIEWS_TABLE.c.rating,
                REVIEWS_TABLE.c.text,
            ),
        },
    )
    REGISTRY.map_imperatively(
        Hotel,
        HOTELS_TABLE,
        properties={
            "details": composite(
                HotelDetails,
                HOTELS_TABLE.c.name,
                HOTELS_TABLE.c.description,
            ),
            "address": composite(
                HotelAddress,
                HOTELS_TABLE.c.city,
                HOTELS_TABLE.c.street,
                HOTELS_TABLE.c.building,
                HOTELS_TABLE.c.latitude,
                HOTELS_TABLE.c.longitude,
            ),
            "classification": composite(
                HotelClassification,
                HOTELS_TABLE.c.property_type,
                HOTELS_TABLE.c.stars,
            ),
        },
    )
    REGISTRY.map_imperatively(
        Room,
        ROOMS_TABLE,
        properties={
            "details": composite(
                RoomDetails,
                ROOMS_TABLE.c.name,
                ROOMS_TABLE.c.description,
            ),
            "specification": composite(
                RoomSpecification,
                ROOMS_TABLE.c.category,
                ROOMS_TABLE.c.capacity,
                ROOMS_TABLE.c.area,
            ),
            "price": composite(
                Money,
                ROOMS_TABLE.c.price_amount,
            ),
        },
    )
    REGISTRY.map_imperatively(
        Account,
        ACCOUNTS_TABLE,
        properties={
            "profile": composite(
                GuestProfile,
                ACCOUNTS_TABLE.c.last_name,
                ACCOUNTS_TABLE.c.first_name,
                ACCOUNTS_TABLE.c.middle_name,
                ACCOUNTS_TABLE.c.phone,
                ACCOUNTS_TABLE.c.age,
            ),
        },
    )
