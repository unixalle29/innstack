from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID

from innstack.shared.identity.account_role import AccountRole


@dataclass(frozen=True, slots=True)
class Principal:
    account_id: UUID
    role: AccountRole


class PrincipalProvider(ABC):
    @abstractmethod
    def get_principal(self) -> Principal: ...
