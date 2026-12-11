from dataclasses import dataclass

from innstack import BusinessError, FailureKind, UseCase, UseCaseHandler
from innstack.modules.identity.application.models.account_summary import AccountSummary
from innstack.modules.identity.application.models.session_tokens import SessionTokens
from innstack.modules.identity.application.protocols.account_reader import AccountReader
from innstack.modules.identity.application.protocols.session_token_issuer import SessionTokenIssuer


@dataclass(slots=True, frozen=True)
class RenewSessionCommand(UseCase[tuple[AccountSummary, SessionTokens]]):
    refresh_token: str


class RenewSessionHandler(UseCaseHandler[RenewSessionCommand, tuple[AccountSummary, SessionTokens]]):
    def __init__(self, account_reader: AccountReader, session_token_issuer: SessionTokenIssuer) -> None:
        self._account_reader = account_reader
        self._session_token_issuer = session_token_issuer

    async def execute(self, request: RenewSessionCommand) -> tuple[AccountSummary, SessionTokens]:
        account_id = self._session_token_issuer.decode_refresh_token(token=request.refresh_token)
        if account_id is None:
            message = "Invalid or expired refresh token"
            raise BusinessError(error_message=message, error_type=FailureKind.UNAUTHENTICATED)

        account = await self._account_reader.find_by_id(account_id=account_id)
        if account is None:
            message = f"Account '{account_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        tokens = SessionTokens(
            access_token=self._session_token_issuer.issue_access_token(account_id=account.id, role=account.role),
            refresh_token=self._session_token_issuer.issue_refresh_token(account_id=account.id),
        )
        return account, tokens
