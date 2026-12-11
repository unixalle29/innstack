from dataclasses import dataclass

from innstack import (
    BusinessError,
    DomainEventPublisher,
    FailureKind,
    UnitOfWork,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.identity.application.models.account_summary import AccountSummary
from innstack.modules.identity.application.models.session_tokens import SessionTokens
from innstack.modules.identity.application.protocols.account_reader import AccountReader
from innstack.modules.identity.application.protocols.password_hasher import PasswordHasher
from innstack.modules.identity.application.protocols.session_token_issuer import SessionTokenIssuer
from innstack.modules.identity.domain.account.account import Account
from innstack.modules.identity.domain.account.account_repository import AccountRepository
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile


@dataclass(slots=True, frozen=True)
class RegisterAccountCommand(UseCase[tuple[AccountSummary, SessionTokens]]):
    username: str
    password: str
    profile: GuestProfile


class RegisterAccountHandler(UseCaseHandler[RegisterAccountCommand, tuple[AccountSummary, SessionTokens]]):
    def __init__(
        self,
        *,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
        account_repository: AccountRepository,
        account_reader: AccountReader,
        password_hasher: PasswordHasher,
        session_token_issuer: SessionTokenIssuer,
    ) -> None:
        self._transaction_manager = transaction_manager
        self._publisher = publisher
        self._account_repository = account_repository
        self._account_reader = account_reader
        self._password_hasher = password_hasher
        self._session_token_issuer = session_token_issuer

    async def execute(self, request: RegisterAccountCommand) -> tuple[AccountSummary, SessionTokens]:
        existing = await self._account_repository.find_by_username(username=request.username)
        if existing is not None:
            message = "Username is already taken"
            raise BusinessError(error_message=message, error_type=FailureKind.ALREADY_EXISTS)

        password_hash = await self._password_hasher.hash(raw_password=request.password)
        account = Account.register(username=request.username, password_hash=password_hash, profile=request.profile)
        await self._account_repository.save(account=account)
        for notification in account.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._account_reader.find_by_id(account_id=account.id)
        if summary is None:
            message = f"Account '{account.id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        tokens = SessionTokens(
            access_token=self._session_token_issuer.issue_access_token(account_id=account.id, role=account.role),
            refresh_token=self._session_token_issuer.issue_refresh_token(account_id=account.id),
        )
        return summary, tokens
