from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from innstack import AccountRole, DomainEvent
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile

if TYPE_CHECKING:
    from innstack.modules.identity.domain.account.account import Account


@dataclass(slots=True, frozen=True)
class AccountRegistered(DomainEvent):
    id: UUID
    username: str
    password_hash: str
    profile: GuestProfile

    @staticmethod
    def from_aggregate(account: "Account") -> "AccountRegistered":
        return AccountRegistered(account.id, account.username, account.password_hash, account.profile)


@dataclass(slots=True, frozen=True)
class AccountProfileUpdated(DomainEvent):
    id: UUID
    profile: GuestProfile

    @staticmethod
    def from_aggregate(account: "Account") -> "AccountProfileUpdated":
        return AccountProfileUpdated(id=account.id, profile=account.profile)


@dataclass(slots=True, frozen=True)
class AccountPasswordUpdated(DomainEvent):
    id: UUID
    password_hash: str

    @staticmethod
    def from_aggregate(account: "Account") -> "AccountPasswordUpdated":
        return AccountPasswordUpdated(id=account.id, password_hash=account.password_hash)


@dataclass(slots=True, frozen=True)
class AccountRoleUpdated(DomainEvent):
    id: UUID
    role: AccountRole

    @staticmethod
    def from_aggregate(account: "Account") -> "AccountRoleUpdated":
        return AccountRoleUpdated(id=account.id, role=account.role)
