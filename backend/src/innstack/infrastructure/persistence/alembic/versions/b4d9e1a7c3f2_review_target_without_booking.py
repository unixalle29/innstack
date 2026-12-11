from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "b4d9e1a7c3f2"
down_revision: str | Sequence[str] | None = "e2b7d4c9a1f6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint("uq_reviews_booking_id", "reviews", type_="unique")
    op.drop_constraint("reviews_booking_id_fkey", "reviews", type_="foreignkey")
    op.drop_constraint("reviews_hotel_id_fkey", "reviews", type_="foreignkey")
    op.drop_constraint("reviews_room_id_fkey", "reviews", type_="foreignkey")
    op.drop_index("ix_reviews_hotel_id", table_name="reviews")
    op.drop_index("ix_reviews_room_id", table_name="reviews")
    op.drop_column("reviews", "booking_id")
    op.drop_column("reviews", "hotel_id")
    op.drop_column("reviews", "room_id")

    review_target_type = sa.Enum("HOTEL", "ROOM", name="review_target_type")
    review_target_type.create(op.get_bind(), checkfirst=True)
    op.add_column("reviews", sa.Column("target_type", review_target_type, nullable=False))
    op.add_column("reviews", sa.Column("target_id", sa.Uuid(), nullable=False))

    op.create_unique_constraint(
        "uq_reviews_account_target",
        "reviews",
        ["account_id", "target_type", "target_id"],
    )
    op.create_index("ix_reviews_account_id", "reviews", ["account_id"])
    op.create_index("ix_reviews_target", "reviews", ["target_type", "target_id"])


def downgrade() -> None:
    op.drop_index("ix_reviews_target", table_name="reviews")
    op.drop_index("ix_reviews_account_id", table_name="reviews")
    op.drop_constraint("uq_reviews_account_target", "reviews", type_="unique")
    op.drop_column("reviews", "target_id")
    op.drop_column("reviews", "target_type")
    sa.Enum(name="review_target_type").drop(op.get_bind(), checkfirst=True)

    op.add_column("reviews", sa.Column("booking_id", sa.Uuid(), nullable=False))
    op.add_column("reviews", sa.Column("hotel_id", sa.Uuid(), nullable=False))
    op.add_column("reviews", sa.Column("room_id", sa.Uuid(), nullable=False))
    op.create_foreign_key(
        "reviews_booking_id_fkey",
        "reviews",
        "bookings",
        ["booking_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "reviews_hotel_id_fkey",
        "reviews",
        "hotels",
        ["hotel_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_foreign_key(
        "reviews_room_id_fkey",
        "reviews",
        "rooms",
        ["room_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_unique_constraint("uq_reviews_booking_id", "reviews", ["booking_id"])
    op.create_index("ix_reviews_hotel_id", "reviews", ["hotel_id"])
    op.create_index("ix_reviews_room_id", "reviews", ["room_id"])
