from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "e7a1b2c3d4f5"
down_revision: str | Sequence[str] | None = "c9d8e7f6a5b4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS set_amenities_updated_at ON amenities")
    op.drop_index("ix_amenities_type", table_name="amenities")
    op.drop_table("amenities")
    sa.Enum(name="amenity_type").drop(op.get_bind(), checkfirst=True)


def downgrade() -> None:
    op.create_table(
        "amenities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("type", sa.Enum("HOTEL", "ROOM", name="amenity_type"), nullable=False),
        sa.Column("text", sa.String(length=100), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_amenities_type", "amenities", ["type"])
    op.execute(
        "CREATE TRIGGER set_amenities_updated_at BEFORE UPDATE ON amenities "
        "FOR EACH ROW EXECUTE FUNCTION set_updated_at()"
    )
