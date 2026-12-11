from dataclasses import dataclass
from uuid import UUID

from innstack import (
    AccountRole,
    BusinessError,
    DomainEventPublisher,
    FailureKind,
    PrincipalProvider,
    UnitOfWork,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.identity.application.models.account_summary import AccountSummary
from innstack.modules.identity.application.protocols.account_reader import AccountReader
from innstack.modules.identity.domain.account.account_repository import AccountRepository


@dataclass(slots=True, frozen=True)
class UpdateAccountRoleCommand(UseCase[AccountSummary]):
    account_id: UUID
    role: AccountRole


class UpdateAccountRoleHandler(UseCaseHandler[UpdateAccountRoleCommand, AccountSummary]):
    def __init__(
        self,
        *,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
        identity_provider: PrincipalProvider,
        account_repository: AccountRepository,
        account_reader: AccountReader,
    ) -> None:
        self._transaction_manager = transaction_manager
        self._publisher = publisher
        self._identity_provider = identity_provider
        self._account_repository = account_repository
        self._account_reader = account_reader

    async def execute(self, request: UpdateAccountRoleCommand) -> AccountSummary:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        if principal.account_id == request.account_id:
            message = "You cannot change your own role"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        account = await self._account_repository.find_by_id(account_id=request.account_id)
        if account is None:
            message = f"Account '{request.account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        account.update_role(role=request.role)
        for notification in account.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._account_reader.find_by_id(account_id=account.id)
        if summary is None:
            message = f"Account '{account.id}' not found after role update"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
