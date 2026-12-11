from dataclasses import dataclass
from uuid import UUID

from innstack import AccountRole, BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.identity.application.models.account_summary import AccountSummary
from innstack.modules.identity.application.protocols.account_reader import AccountReader


@dataclass(slots=True, frozen=True)
class GetAccountQuery(UseCase[AccountSummary]):
    account_id: UUID


class GetAccountHandler(UseCaseHandler[GetAccountQuery, AccountSummary]):
    def __init__(self, identity_provider: PrincipalProvider, account_reader: AccountReader) -> None:
        self._identity_provider = identity_provider
        self._account_reader = account_reader

    async def execute(self, request: GetAccountQuery) -> AccountSummary:
        principal = self._identity_provider.get_principal()
        account = await self._account_reader.find_by_id(account_id=request.account_id)
        if account is None:
            message = f"Account '{request.account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        if account.id != principal.account_id and principal.role is not AccountRole.ADMIN:
            message = f"Access to account '{request.account_id}' is forbidden"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        return account
