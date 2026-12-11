from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.identity.domain.account.account import Account


class AccountRepository(ABC):
    @abstractmethod
    async def save(self, account: Account) -> None: ...
    @abstractmethod
    async def find_by_id(self, account_id: UUID) -> Account | None: ...
    @abstractmethod
    async def find_by_username(self, username: str) -> Account | None: ...
