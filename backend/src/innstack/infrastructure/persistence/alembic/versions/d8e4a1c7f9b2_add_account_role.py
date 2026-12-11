from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d8e4a1c7f9b2"
down_revision: str | Sequence[str] | None = "c6d1f4a8b2e7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    account_role = sa.Enum("GUEST", "MANAGER", "ADMIN", name="account_role")
    account_role.create(op.get_bind(), checkfirst=True)

    op.add_column(
        "accounts",
        sa.Column("role", account_role, nullable=False, server_default=sa.text("'GUEST'")),
    )
    op.create_index("ix_accounts_role", "accounts", ["role"])


def downgrade() -> None:
    op.drop_index("ix_accounts_role", table_name="accounts")
    op.drop_column("accounts", "role")
    sa.Enum(name="account_role").drop(op.get_bind(), checkfirst=True)
