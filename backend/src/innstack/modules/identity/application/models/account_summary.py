from dataclasses import dataclass, field
from datetime import datetime
from uuid import UUID

from innstack import AccountRole
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile


@dataclass(slots=True, frozen=True)
class AccountSummary:
    id: UUID
    username: str
    profile: GuestProfile
    role: AccountRole
    created_at: datetime
    updated_at: datetime


@dataclass(slots=True, frozen=True)
class AccountFilters:
    role: AccountRole | None = field(default=None)


@dataclass(slots=True, frozen=True)
class Accounts:
    items: tuple[AccountSummary, ...]
    total: int
