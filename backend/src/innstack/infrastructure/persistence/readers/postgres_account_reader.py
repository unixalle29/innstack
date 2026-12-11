from uuid import UUID

from sqlalchemy import Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from innstack import AccountRole, PageRequest
from innstack.infrastructure.persistence.database_schema import ACCOUNTS_TABLE
from innstack.modules.identity.application.models.account_summary import (
    AccountFilters,
    Accounts,
    AccountSummary,
)
from innstack.modules.identity.application.protocols.account_reader import AccountReader
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile


class PostgresAccountReader(AccountReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _to_summary(self, row: Row) -> AccountSummary:
        return AccountSummary(
            id=row.id,
            username=row.username,
            profile=GuestProfile(
                last_name=row.last_name,
                first_name=row.first_name,
                middle_name=row.middle_name,
                phone=row.phone,
                age=row.age,
            ),
            role=AccountRole(row.role),
            created_at=row.created_at,
            updated_at=row.updated_at,
        )

    async def find_by_id(self, account_id: UUID) -> AccountSummary | None:
        stmt = select(ACCOUNTS_TABLE).where(ACCOUNTS_TABLE.c.id == account_id)
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    async def list_all(self, filters: AccountFilters, pagination: PageRequest) -> Accounts:
        conditions = []
        if filters.role is not None:
            conditions.append(ACCOUNTS_TABLE.c.role == filters.role)

        stmt = select(ACCOUNTS_TABLE).where(*conditions)
        count_stmt = select(func.count()).select_from(ACCOUNTS_TABLE).where(*conditions)

        stmt = stmt.order_by(ACCOUNTS_TABLE.c.created_at.desc(), ACCOUNTS_TABLE.c.id.asc())
        stmt = stmt.offset(pagination.offset).limit(pagination.limit)
        rows = (await self._session.execute(stmt)).all()
        total = (await self._session.execute(count_stmt)).scalar_one()
        return Accounts(items=tuple(self._to_summary(row) for row in rows), total=total)
