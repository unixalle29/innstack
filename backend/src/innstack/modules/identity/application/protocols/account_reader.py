from abc import ABC, abstractmethod
from uuid import UUID

from innstack import PageRequest
from innstack.modules.identity.application.models.account_summary import (
    AccountFilters,
    Accounts,
    AccountSummary,
)


class AccountReader(ABC):
    @abstractmethod
    async def find_by_id(self, account_id: UUID) -> AccountSummary | None: ...
    @abstractmethod
    async def list_all(self, filters: AccountFilters, pagination: PageRequest) -> Accounts: ...
