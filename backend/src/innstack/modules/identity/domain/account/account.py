from dataclasses import dataclass, field
from uuid import UUID, uuid4

from innstack import AccountRole, AggregateRoot
from innstack.modules.identity.domain.account.account_events import (
    AccountPasswordUpdated,
    AccountProfileUpdated,
    AccountRegistered,
    AccountRoleUpdated,
)
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile


@dataclass(kw_only=True)
class Account(AggregateRoot[UUID]):
    id: UUID = field(default_factory=uuid4)
    username: str
    password_hash: str
    profile: GuestProfile
    role: AccountRole = AccountRole.GUEST

    def update_profile(self, profile: GuestProfile) -> None:
        self.profile = profile
        self.record_domain_event(event=AccountProfileUpdated.from_aggregate(self))

    def update_password(self, password_hash: str) -> None:
        self.password_hash = password_hash
        self.record_domain_event(event=AccountPasswordUpdated.from_aggregate(self))

    def update_role(self, role: AccountRole) -> None:
        self.role = role
        self.record_domain_event(event=AccountRoleUpdated.from_aggregate(self))

    @staticmethod
    def register(*, username: str, password_hash: str, profile: GuestProfile) -> "Account":
        account = Account(username=username, password_hash=password_hash, profile=profile)
        account.record_domain_event(event=AccountRegistered.from_aggregate(account))
        return account
