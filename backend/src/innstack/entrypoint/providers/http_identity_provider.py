from dishka import Provider, Scope, WithParents, provide, provide_all
from fastapi import Request

from innstack.entrypoint.settings import Settings
from innstack.infrastructure.bcrypt_password_hasher import BcryptPasswordHasher
from innstack.infrastructure.jwt_session_token_issuer import JwtSessionTokenIssuer
from innstack.infrastructure.persistence.readers.postgres_account_reader import PostgresAccountReader
from innstack.infrastructure.persistence.repositories.postgres_account_repository import (
    PostgresAccountRepository,
)
from innstack.modules.identity.application.protocols.session_token_issuer import SessionTokenIssuer
from innstack.presentation.http.principal_provider import HttpPrincipalProvider


class HttpIdentityModuleProvider(Provider):
    sql_readers = provide_all(WithParents[PostgresAccountReader], scope=Scope.REQUEST)
    sql_repositories = provide_all(WithParents[PostgresAccountRepository], scope=Scope.REQUEST)

    @provide(scope=Scope.APP, provides=WithParents[BcryptPasswordHasher])
    def bcrypt_password_hasher(self) -> WithParents[BcryptPasswordHasher]:
        return BcryptPasswordHasher()

    @provide(scope=Scope.APP, provides=WithParents[JwtSessionTokenIssuer])
    def jwt_session_token_issuer(self, config: Settings) -> WithParents[JwtSessionTokenIssuer]:
        return JwtSessionTokenIssuer(config=config)

    @provide(scope=Scope.REQUEST, provides=WithParents[HttpPrincipalProvider])
    def principal_provider(self, request: Request, auth_tokens: SessionTokenIssuer) -> HttpPrincipalProvider:
        return HttpPrincipalProvider(request=request, auth_tokens=auth_tokens)
