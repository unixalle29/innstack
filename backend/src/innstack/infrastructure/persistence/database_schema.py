from sqlalchemy import (
    BigInteger,
    Column,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    UniqueConstraint,
    Uuid,
    text,
)
from sqlalchemy.dialects.postgresql import ExcludeConstraint

from innstack import AccountRole
from innstack.infrastructure.persistence.sqla_types import BookingGuestList
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetStatus,
    CatalogAssetTargetType,
)
from innstack.modules.catalog.domain.hotel.hotel_value_objects import PropertyType
from innstack.modules.catalog.domain.room.room_value_objects import RoomCategory
from innstack.modules.reviews.domain.review.review_value_objects import ReviewTargetType

DATABASE_SCHEMA = MetaData()

ACCOUNTS_TABLE = Table(
    "accounts",
    DATABASE_SCHEMA,
    Column("id", Uuid(as_uuid=True), primary_key=True),
    Column("username", String(24), nullable=False),
    Column("password_hash", String(255), nullable=False),
    Column("last_name", String(50), nullable=False),
    Column("first_name", String(50), nullable=False),
    Column("middle_name", String(50), nullable=False),
    Column("phone", String(32), nullable=False),
    Column("age", Integer, nullable=False),
    Column("role", Enum(AccountRole, name="account_role"), nullable=False, server_default=text("'GUEST'")),
    Column("created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Column("updated_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    UniqueConstraint("username", name="uq_accounts_username"),
    Index("ix_accounts_role", "role"),
)

HOTELS_TABLE = Table(
    "hotels",
    DATABASE_SCHEMA,
    Column("id", Uuid(as_uuid=True), primary_key=True),
    Column("name", String(200), nullable=False),
    Column("description", Text, nullable=False),
    Column("city", String(100), nullable=False),
    Column("street", String(150), nullable=False),
    Column("building", String(20), nullable=False),
    Column("latitude", Float, nullable=False),
    Column("longitude", Float, nullable=False),
    Column("property_type", Enum(PropertyType, name="hotel_property_type"), nullable=False),
    Column("stars", Integer, nullable=False),
    Column("created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Column("updated_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Index("ix_hotels_city", "city"),
    Index("ix_hotels_property_type", "property_type"),
    Index("ix_hotels_stars", "stars"),
)

ROOMS_TABLE = Table(
    "rooms",
    DATABASE_SCHEMA,
    Column("id", Uuid(as_uuid=True), primary_key=True),
    Column("hotel_id", Uuid(as_uuid=True), ForeignKey("hotels.id", ondelete="CASCADE"), nullable=False),
    Column("name", String(160), nullable=False),
    Column("description", Text, nullable=False),
    Column("category", Enum(RoomCategory, name="room_category"), nullable=False),
    Column("capacity", Integer, nullable=False),
    Column("area", Float, nullable=False),
    Column("price_amount", Integer, nullable=False),
    Column("created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Column("updated_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Index("ix_rooms_hotel_id", "hotel_id"),
    Index("ix_rooms_category", "category"),
    Index("ix_rooms_capacity", "capacity"),
    Index("ix_rooms_area", "area"),
    Index("ix_rooms_price_amount", "price_amount"),
)


CATALOG_ASSETS_TABLE = Table(
    "catalog_assets",
    DATABASE_SCHEMA,
    Column("id", Uuid(as_uuid=True), primary_key=True),
    Column(
        "target_type",
        Enum(CatalogAssetTargetType, name="catalog_asset_target_type"),
        nullable=False,
    ),
    Column("target_id", Uuid(as_uuid=True), nullable=False),
    Column("file_name", String(255), nullable=False),
    Column("content_type", String(255), nullable=False),
    Column("size_bytes", BigInteger, nullable=False),
    Column("checksum_algorithm", String(32), nullable=False),
    Column("checksum_value", String(128), nullable=False),
    Column("storage_key", String(512), nullable=False),
    Column("status", Enum(CatalogAssetStatus, name="catalog_asset_status"), nullable=False),
    Column("created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Column("updated_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    UniqueConstraint("storage_key", name="uq_catalog_assets_storage_key"),
    Index("ix_catalog_assets_target", "target_type", "target_id"),
    Index("ix_catalog_assets_status", "status"),
)


FAVORITES_TABLE = Table(
    "favorites",
    DATABASE_SCHEMA,
    Column("id", Uuid(as_uuid=True), primary_key=True),
    Column("account_id", Uuid(as_uuid=True), nullable=False),
    Column("room_id", Uuid(as_uuid=True), nullable=False),
    Column("created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    UniqueConstraint("account_id", "room_id", name="uq_favorites_account_room"),
    Index("ix_favorites_account_id", "account_id"),
    Index("ix_favorites_room_id", "room_id"),
)

BOOKINGS_TABLE = Table(
    "bookings",
    DATABASE_SCHEMA,
    Column("id", Uuid(as_uuid=True), primary_key=True),
    Column("account_id", Uuid(as_uuid=True), nullable=False),
    Column("hotel_id", Uuid(as_uuid=True), nullable=False),
    Column("room_id", Uuid(as_uuid=True), nullable=False),
    Column("check_in", Date, nullable=False),
    Column("check_out", Date, nullable=False),
    Column("status", Enum(BookingStatus, name="booking_status"), nullable=False),
    Column("total_amount", Integer, nullable=False),
    Column("guests", BookingGuestList(), nullable=False),
    Column("created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Column("updated_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    Index("ix_bookings_account_id_check_in", "account_id", "check_in"),
    Index("ix_bookings_room_id_check_in_check_out", "room_id", "check_in", "check_out"),
    Index("ix_bookings_hotel_id", "hotel_id"),
    Index("ix_bookings_status", "status"),
    ExcludeConstraint(
        ("room_id", "="),
        (text("daterange(check_in, check_out, '[)')"), "&&"),
        using="gist",
        where=text("status IN ('PENDING', 'CONFIRMED')"),
        name="ex_bookings_room_dates",
    ),
)

REVIEWS_TABLE = Table(
    "reviews",
    DATABASE_SCHEMA,
    Column("id", Uuid(as_uuid=True), primary_key=True),
    Column("account_id", Uuid(as_uuid=True), nullable=False),
    Column("target_type", Enum(ReviewTargetType, name="review_target_type"), nullable=False),
    Column("target_id", Uuid(as_uuid=True), nullable=False),
    Column("author_name", String(300), nullable=False),
    Column("rating", Integer, nullable=False),
    Column("text", Text, nullable=False),
    Column("created_at", DateTime(timezone=True), server_default=text("now()"), nullable=False),
    UniqueConstraint("account_id", "target_type", "target_id", name="uq_reviews_account_target"),
    Index("ix_reviews_account_id", "account_id"),
    Index("ix_reviews_target", "target_type", "target_id"),
    Index("ix_reviews_created_at", "created_at"),
)
