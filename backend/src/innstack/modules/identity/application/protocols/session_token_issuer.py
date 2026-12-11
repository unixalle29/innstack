from abc import ABC, abstractmethod
from uuid import UUID

from innstack import AccountRole
from innstack.shared.principal_provider import Principal


class SessionTokenIssuer(ABC):
    @abstractmethod
    def issue_access_token(self, account_id: UUID, role: AccountRole) -> str: ...

    @abstractmethod
    def decode_access_token(self, token: str) -> Principal | None: ...

    @abstractmethod
    def issue_refresh_token(self, account_id: UUID) -> str: ...

    @abstractmethod
    def decode_refresh_token(self, token: str) -> UUID | None: ...
