from dataclasses import dataclass

from innstack import BusinessError, FailureKind, UseCase, UseCaseHandler
from innstack.modules.identity.application.models.account_summary import AccountSummary
from innstack.modules.identity.application.models.session_tokens import SessionTokens
from innstack.modules.identity.application.protocols.account_reader import AccountReader
from innstack.modules.identity.application.protocols.password_hasher import PasswordHasher
from innstack.modules.identity.application.protocols.session_token_issuer import SessionTokenIssuer
from innstack.modules.identity.domain.account.account_repository import AccountRepository


@dataclass(slots=True, frozen=True)
class AuthenticateAccountCommand(UseCase[tuple[AccountSummary, SessionTokens]]):
    username: str
    password: str


class AuthenticateAccountHandler(UseCaseHandler[AuthenticateAccountCommand, tuple[AccountSummary, SessionTokens]]):
    def __init__(
        self,
        account_repository: AccountRepository,
        account_reader: AccountReader,
        session_token_issuer: SessionTokenIssuer,
        password_hasher: PasswordHasher,
    ) -> None:
        self._account_repository = account_repository
        self._account_reader = account_reader
        self._session_token_issuer = session_token_issuer
        self._password_hasher = password_hasher

    async def execute(self, request: AuthenticateAccountCommand) -> tuple[AccountSummary, SessionTokens]:
        account = await self._account_repository.find_by_username(username=request.username)
        if account is None:
            message = "Invalid username or password"
            raise BusinessError(error_message=message, error_type=FailureKind.UNAUTHENTICATED)

        if not await self._password_hasher.verify(raw_password=request.password, hashed_password=account.password_hash):
            message = "Invalid username or password"
            raise BusinessError(error_message=message, error_type=FailureKind.UNAUTHENTICATED)

        tokens = SessionTokens(
            access_token=self._session_token_issuer.issue_access_token(account_id=account.id, role=account.role),
            refresh_token=self._session_token_issuer.issue_refresh_token(account_id=account.id),
        )

        summary = await self._account_reader.find_by_id(account_id=account.id)
        if summary is None:
            message = f"Account '{account.id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary, tokens
