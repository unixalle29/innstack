from dataclasses import dataclass

from innstack import BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.identity.application.models.account_summary import AccountSummary
from innstack.modules.identity.application.protocols.account_reader import AccountReader


@dataclass(slots=True, frozen=True)
class GetAuthenticatedAccountQuery(UseCase[AccountSummary]): ...


class GetAuthenticatedAccountHandler(UseCaseHandler[GetAuthenticatedAccountQuery, AccountSummary]):
    def __init__(self, identity_provider: PrincipalProvider, account_reader: AccountReader) -> None:
        self._identity_provider = identity_provider
        self._account_reader = account_reader

    async def execute(self, request: GetAuthenticatedAccountQuery) -> AccountSummary:
        account_id = self._identity_provider.get_principal().account_id
        account = await self._account_reader.find_by_id(account_id=account_id)
        if account is None:
            message = f"Account '{account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return account
