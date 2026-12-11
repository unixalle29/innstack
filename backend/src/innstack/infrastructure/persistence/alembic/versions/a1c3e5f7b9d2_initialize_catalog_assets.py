from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a1c3e5f7b9d2"
down_revision: str | Sequence[str] | None = "f5e4d3c2b1a0"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "catalog_assets",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column(
            "target_type",
            sa.Enum("HOTEL", "ROOM", name="catalog_asset_target_type"),
            nullable=False,
        ),
        sa.Column("target_id", sa.Uuid(), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("content_type", sa.String(length=255), nullable=False),
        sa.Column("size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("checksum_algorithm", sa.String(length=32), nullable=False),
        sa.Column("checksum_value", sa.String(length=128), nullable=False),
        sa.Column("storage_key", sa.String(length=512), nullable=False),
        sa.Column(
            "status",
            sa.Enum("PENDING", "AVAILABLE", "DELETED", name="catalog_asset_status"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("storage_key", name="uq_catalog_assets_storage_key"),
    )
    op.create_index("ix_catalog_assets_target", "catalog_assets", ["target_type", "target_id"])
    op.create_index("ix_catalog_assets_status", "catalog_assets", ["status"])
    op.execute(
        "CREATE TRIGGER set_catalog_assets_updated_at "
        "BEFORE UPDATE ON catalog_assets "
        "FOR EACH ROW EXECUTE FUNCTION set_updated_at()"
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS set_catalog_assets_updated_at ON catalog_assets")
    op.drop_index("ix_catalog_assets_status", table_name="catalog_assets")
    op.drop_index("ix_catalog_assets_target", table_name="catalog_assets")
    op.drop_table("catalog_assets")
    sa.Enum(name="catalog_asset_status").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="catalog_asset_target_type").drop(op.get_bind(), checkfirst=True)
