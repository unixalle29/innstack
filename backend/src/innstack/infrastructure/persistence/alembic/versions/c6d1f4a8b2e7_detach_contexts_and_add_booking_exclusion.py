from collections.abc import Sequence

from alembic import op

revision: str = "c6d1f4a8b2e7"
down_revision: str | Sequence[str] | None = "a1c3e5f7b9d2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS btree_gist")

    op.drop_constraint("bookings_account_id_fkey", "bookings", type_="foreignkey")
    op.drop_constraint("bookings_hotel_id_fkey", "bookings", type_="foreignkey")
    op.drop_constraint("bookings_room_id_fkey", "bookings", type_="foreignkey")
    op.drop_constraint("favorites_account_id_fkey", "favorites", type_="foreignkey")
    op.drop_constraint("reviews_account_id_fkey", "reviews", type_="foreignkey")

    op.execute(
        "ALTER TABLE bookings ADD CONSTRAINT ex_bookings_room_dates "
        "EXCLUDE USING gist ("
        "room_id WITH =, "
        "daterange(check_in, check_out, '[)') WITH &&"
        ") WHERE (status IN ('PENDING', 'CONFIRMED'))"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE bookings DROP CONSTRAINT IF EXISTS ex_bookings_room_dates")

    op.create_foreign_key(
        "reviews_account_id_fkey",
        "reviews",
        "accounts",
        ["account_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "favorites_account_id_fkey",
        "favorites",
        "accounts",
        ["account_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "bookings_account_id_fkey",
        "bookings",
        "accounts",
        ["account_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_foreign_key("bookings_hotel_id_fkey", "bookings", "hotels", ["hotel_id"], ["id"])
    op.create_foreign_key("bookings_room_id_fkey", "bookings", "rooms", ["room_id"], ["id"])

    op.execute("DROP EXTENSION IF EXISTS btree_gist")
