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
from innstack.modules.identity.application.protocols.password_hasher import PasswordHasher
from innstack.modules.identity.domain.account.account_repository import AccountRepository


@dataclass(slots=True, frozen=True)
class UpdatePasswordCommand(UseCase[AccountSummary]):
    old_password: str
    new_password: str


class UpdatePasswordHandler(UseCaseHandler[UpdatePasswordCommand, AccountSummary]):
    def __init__(
        self,
        *,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
        identity_provider: PrincipalProvider,
        account_repository: AccountRepository,
        account_reader: AccountReader,
        password_hasher: PasswordHasher,
    ) -> None:
        self._transaction_manager = transaction_manager
        self._publisher = publisher
        self._identity_provider = identity_provider
        self._account_repository = account_repository
        self._account_reader = account_reader
        self._password_hasher = password_hasher

    async def execute(self, request: UpdatePasswordCommand) -> AccountSummary:
        account_id = self._identity_provider.get_principal().account_id
        account = await self._account_repository.find_by_id(account_id=account_id)
        if account is None:
            message = f"Account '{account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        if not await self._password_hasher.verify(
            raw_password=request.old_password, hashed_password=account.password_hash
        ):
            message = "Old password is incorrect"
            raise BusinessError(error_message=message, error_type=FailureKind.UNAUTHENTICATED)

        password_hash = await self._password_hasher.hash(raw_password=request.new_password)
        account.update_password(password_hash=password_hash)
        for notification in account.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._account_reader.find_by_id(account_id=account_id)
        if summary is None:
            message = f"Account '{account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
