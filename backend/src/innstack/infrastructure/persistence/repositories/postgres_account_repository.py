from uuid import UUID

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql.operators import eq

from innstack.infrastructure.persistence.integrity_errors import raise_integrity_error
from innstack.modules.identity.domain.account.account import Account
from innstack.modules.identity.domain.account.account_repository import AccountRepository


class PostgresAccountRepository(AccountRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, account: Account) -> None:
        self._session.add(account)
        try:
            await self._session.flush()
        except IntegrityError as error:
            raise_integrity_error(error, unique_message="Username is already taken")

    async def find_by_id(self, account_id: UUID) -> Account | None:
        stmt = select(Account).where(eq(Account.id, account_id))  # type: ignore[call-overload]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    async def find_by_username(self, username: str) -> Account | None:
        stmt = select(Account).where(eq(Account.username, username))  # type: ignore[call-overload, misc]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    def _reconstitute(self, entity: Account) -> Account:
        object.__setattr__(entity, "domain_events", [])
        return entity
