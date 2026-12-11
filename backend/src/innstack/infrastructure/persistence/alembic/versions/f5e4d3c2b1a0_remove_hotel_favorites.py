from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "f5e4d3c2b1a0"
down_revision: str | Sequence[str] | None = "b4d9e1a7c3f2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("DELETE FROM favorites WHERE target_type = 'HOTEL'")
    op.drop_constraint("uq_favorites_account_target", "favorites", type_="unique")
    op.drop_index("ix_favorites_target", table_name="favorites")
    op.drop_column("favorites", "target_type")
    op.alter_column("favorites", "target_id", new_column_name="room_id")
    op.create_unique_constraint("uq_favorites_account_room", "favorites", ["account_id", "room_id"])
    op.create_index("ix_favorites_room_id", "favorites", ["room_id"])
    op.execute("DROP TYPE IF EXISTS favorite_target_type")


def downgrade() -> None:
    favorite_target_type = sa.Enum("HOTEL", "ROOM", name="favorite_target_type")
    favorite_target_type.create(op.get_bind(), checkfirst=True)
    op.drop_index("ix_favorites_room_id", table_name="favorites")
    op.drop_constraint("uq_favorites_account_room", "favorites", type_="unique")
    op.alter_column("favorites", "room_id", new_column_name="target_id")
    op.add_column(
        "favorites",
        sa.Column("target_type", favorite_target_type, nullable=False, server_default="ROOM"),
    )
    op.alter_column("favorites", "target_type", server_default=None)
    op.create_unique_constraint("uq_favorites_account_target", "favorites", ["account_id", "target_type", "target_id"])
    op.create_index("ix_favorites_target", "favorites", ["target_type", "target_id"])
