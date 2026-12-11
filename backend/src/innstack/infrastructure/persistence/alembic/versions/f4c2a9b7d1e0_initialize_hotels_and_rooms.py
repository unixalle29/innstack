from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "f4c2a9b7d1e0"
down_revision: str | Sequence[str] | None = "e7a1b2c3d4f5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "hotels",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("city", sa.String(length=100), nullable=False),
        sa.Column("street", sa.String(length=150), nullable=False),
        sa.Column("building", sa.String(length=20), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column(
            "property_type", sa.Enum("HOTEL", "APARTMENT", "GUEST_HOUSE", name="hotel_property_type"), nullable=False
        ),
        sa.Column("stars", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_hotels_city", "hotels", ["city"])
    op.create_index("ix_hotels_property_type", "hotels", ["property_type"])
    op.create_index("ix_hotels_stars", "hotels", ["stars"])
    op.execute(
        "CREATE TRIGGER set_hotels_updated_at BEFORE UPDATE ON hotels FOR EACH ROW EXECUTE FUNCTION set_updated_at()"
    )

    op.create_table(
        "rooms",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("hotel_id", sa.Uuid(), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("category", sa.Enum("STANDARD", "COMFORT", "SUITE", "FAMILY", name="room_category"), nullable=False),
        sa.Column("capacity", sa.Integer(), nullable=False),
        sa.Column("area", sa.Float(), nullable=False),
        sa.Column("price_amount", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["hotel_id"], ["hotels.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_rooms_hotel_id", "rooms", ["hotel_id"])
    op.create_index("ix_rooms_category", "rooms", ["category"])
    op.create_index("ix_rooms_capacity", "rooms", ["capacity"])
    op.create_index("ix_rooms_area", "rooms", ["area"])
    op.create_index("ix_rooms_price_amount", "rooms", ["price_amount"])
    op.execute(
        "CREATE TRIGGER set_rooms_updated_at BEFORE UPDATE ON rooms FOR EACH ROW EXECUTE FUNCTION set_updated_at()"
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS set_rooms_updated_at ON rooms")
    op.drop_index("ix_rooms_price_amount", table_name="rooms")
    op.drop_index("ix_rooms_area", table_name="rooms")
    op.drop_index("ix_rooms_capacity", table_name="rooms")
    op.drop_index("ix_rooms_category", table_name="rooms")
    op.drop_index("ix_rooms_hotel_id", table_name="rooms")
    op.drop_table("rooms")
    sa.Enum(name="room_category").drop(op.get_bind(), checkfirst=True)

    op.execute("DROP TRIGGER IF EXISTS set_hotels_updated_at ON hotels")
    op.drop_index("ix_hotels_stars", table_name="hotels")
    op.drop_index("ix_hotels_property_type", table_name="hotels")
    op.drop_index("ix_hotels_city", table_name="hotels")
    op.drop_table("hotels")
    sa.Enum(name="hotel_property_type").drop(op.get_bind(), checkfirst=True)
