from dataclasses import dataclass, field

from innstack import AccountRole, BusinessError, FailureKind, PageRequest, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.identity.application.models.account_summary import (
    AccountFilters,
    Accounts,
)
from innstack.modules.identity.application.protocols.account_reader import AccountReader


@dataclass(slots=True, frozen=True)
class GetAccountsQuery(UseCase[Accounts]):
    filters: AccountFilters = field(default_factory=AccountFilters)
    pagination: PageRequest = field(default_factory=PageRequest)


class GetAccountsHandler(UseCaseHandler[GetAccountsQuery, Accounts]):
    def __init__(self, identity_provider: PrincipalProvider, account_reader: AccountReader) -> None:
        self._identity_provider = identity_provider
        self._account_reader = account_reader

    async def execute(self, request: GetAccountsQuery) -> Accounts:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        return await self._account_reader.list_all(filters=request.filters, pagination=request.pagination)
