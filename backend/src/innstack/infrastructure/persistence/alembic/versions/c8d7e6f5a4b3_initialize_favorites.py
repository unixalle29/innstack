from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c8d7e6f5a4b3"
down_revision: str | Sequence[str] | None = "f4c2a9b7d1e0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "favorites",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("account_id", sa.Uuid(), nullable=False),
        sa.Column("target_type", sa.Enum("HOTEL", "ROOM", name="favorite_target_type"), nullable=False),
        sa.Column("target_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["account_id"], ["accounts.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("account_id", "target_type", "target_id", name="uq_favorites_account_target"),
    )
    op.create_index("ix_favorites_account_id", "favorites", ["account_id"])
    op.create_index("ix_favorites_target", "favorites", ["target_type", "target_id"])


def downgrade() -> None:
    op.drop_index("ix_favorites_target", table_name="favorites")
    op.drop_index("ix_favorites_account_id", table_name="favorites")
    op.drop_table("favorites")
    sa.Enum(name="favorite_target_type").drop(op.get_bind(), checkfirst=True)
