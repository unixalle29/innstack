from dataclasses import dataclass

from innstack import (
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
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile


@dataclass(slots=True, frozen=True)
class UpdateAccountProfileCommand(UseCase[AccountSummary]):
    profile: GuestProfile


class UpdateAccountProfileHandler(UseCaseHandler[UpdateAccountProfileCommand, AccountSummary]):
    def __init__(
        self,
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

    async def execute(self, request: UpdateAccountProfileCommand) -> AccountSummary:
        account_id = self._identity_provider.get_principal().account_id
        account = await self._account_repository.find_by_id(account_id=account_id)
        if account is None:
            message = f"Account '{account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        account.update_profile(profile=request.profile)
        for notification in account.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._account_reader.find_by_id(account_id=account_id)
        if summary is None:
            message = f"Account '{account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
