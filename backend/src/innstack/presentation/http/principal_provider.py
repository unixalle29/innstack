import re
from typing import NoReturn

from fastapi import HTTPException, Request
from starlette.status import HTTP_401_UNAUTHORIZED

from innstack import PrincipalProvider
from innstack.modules.identity.application.protocols.session_token_issuer import SessionTokenIssuer
from innstack.shared.principal_provider import Principal


class HttpPrincipalProvider(PrincipalProvider):
    def __init__(self, request: Request, auth_tokens: SessionTokenIssuer) -> None:
        self._request = request
        self._auth_tokens = auth_tokens

    def get_principal(self) -> Principal:
        token = self._get_access_token()
        principal = self._auth_tokens.decode_access_token(token)
        if principal is None:
            self._raise_unauthenticated("Invalid or expired access token")
        return principal

    def _get_access_token(self) -> str:
        auth_header = self._request.headers.get("Authorization")
        if not auth_header:
            self._raise_unauthenticated("Authorization header is missing")
        match = re.match(r"^[Bb]earer\s+(.+)$", auth_header)
        if not match:
            self._raise_unauthenticated("Invalid authorization header format. Expected: 'Bearer <token>'")
        return match.group(1)

    def _raise_unauthenticated(self, message: str) -> NoReturn:
        raise HTTPException(status_code=HTTP_401_UNAUTHORIZED, detail=message, headers={"WWW-Authenticate": "Bearer"})
