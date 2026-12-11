from collections.abc import Sequence

from alembic import op

revision: str = "b5e8c2d4f7a1"
down_revision: str | Sequence[str] | None = "d8e4a1c7f9b2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("UPDATE accounts SET role = 'GUEST' WHERE role = 'MANAGER'")
    op.execute("ALTER TABLE accounts ALTER COLUMN role DROP DEFAULT")
    op.execute("ALTER TYPE account_role RENAME TO account_role_old")
    op.execute("CREATE TYPE account_role AS ENUM ('GUEST', 'ADMIN')")
    op.execute("ALTER TABLE accounts ALTER COLUMN role TYPE account_role USING role::text::account_role")
    op.execute("ALTER TABLE accounts ALTER COLUMN role SET DEFAULT 'GUEST'")
    op.execute("DROP TYPE account_role_old")


def downgrade() -> None:
    op.execute("ALTER TABLE accounts ALTER COLUMN role DROP DEFAULT")
    op.execute("ALTER TYPE account_role RENAME TO account_role_old")
    op.execute("CREATE TYPE account_role AS ENUM ('GUEST', 'MANAGER', 'ADMIN')")
    op.execute("ALTER TABLE accounts ALTER COLUMN role TYPE account_role USING role::text::account_role")
    op.execute("ALTER TABLE accounts ALTER COLUMN role SET DEFAULT 'GUEST'")
    op.execute("DROP TYPE account_role_old")
