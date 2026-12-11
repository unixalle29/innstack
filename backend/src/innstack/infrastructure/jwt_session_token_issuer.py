from datetime import datetime, timedelta, timezone
from uuid import UUID

from jwt import PyJWTError, decode, encode

from innstack import AccountRole
from innstack.entrypoint.settings import Settings
from innstack.modules.identity.application.protocols.session_token_issuer import SessionTokenIssuer
from innstack.shared.principal_provider import Principal


class JwtSessionTokenIssuer(SessionTokenIssuer):
    def __init__(self, config: Settings) -> None:
        self._secret = config.jwt.secret
        self._algorithm = config.jwt.algorithm

    def issue_access_token(self, account_id: UUID, role: AccountRole) -> str:
        expires_in = (datetime.now(tz=timezone.utc) + timedelta(days=1)).timestamp()
        return encode(
            payload={"type": "access", "account_id": str(account_id), "role": role.value, "exp": expires_in},
            key=self._secret,
            algorithm=self._algorithm,
        )

    def decode_access_token(self, token: str) -> Principal | None:
        try:
            payload = decode(jwt=token, key=self._secret, algorithms=[self._algorithm])
        except PyJWTError:
            return None
        if payload.get("type") != "access":
            return None
        try:
            account_id = UUID(payload["account_id"])
            role = AccountRole(payload.get("role", AccountRole.GUEST.value))
        except (KeyError, ValueError, TypeError):
            return None
        return Principal(account_id=account_id, role=role)

    def issue_refresh_token(self, account_id: UUID) -> str:
        expires_in = (datetime.now(tz=timezone.utc) + timedelta(days=7)).timestamp()
        return encode(
            payload={"type": "refresh", "account_id": str(account_id), "exp": expires_in},
            key=self._secret,
            algorithm=self._algorithm,
        )

    def decode_refresh_token(self, token: str) -> UUID | None:
        try:
            payload = decode(jwt=token, key=self._secret, algorithms=[self._algorithm])
        except PyJWTError:
            return None
        if payload.get("type") != "refresh":
            return None
        try:
            return UUID(payload["account_id"])
        except (KeyError, ValueError, TypeError):
            return None
