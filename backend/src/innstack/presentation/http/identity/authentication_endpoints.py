from typing import Annotated

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Body, Request
from starlette.status import HTTP_200_OK, HTTP_201_CREATED

from innstack import UseCaseBus
from innstack.modules.identity.application.commands.authenticate_account import AuthenticateAccountCommand
from innstack.modules.identity.application.commands.register_account import RegisterAccountCommand
from innstack.modules.identity.application.commands.renew_session import RenewSessionCommand
from innstack.modules.identity.application.models.account_summary import AccountSummary
from innstack.modules.identity.application.models.session_tokens import SessionTokens
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.identity.identity_openapi_responses import (
    AUTHENTICATION_ENROLLMENTS_RESPONSES,
    AUTHENTICATION_SESSIONS_RESPONSES,
    SESSION_RENEWAL_RESPONSES,
)
from innstack.presentation.http.identity.identity_request_validators import (
    validate_authenticate_account_request,
    validate_register_account_request,
    validate_session_renewal_request,
)
from innstack.presentation.http.identity.identity_requests import (
    AuthenticateAccountRequest,
    RegisterAccountRequest,
    RenewSessionRequest,
)
from innstack.presentation.http.identity.identity_responses import AccountResponse, SessionResponse

TAGS = [{"name": "Identity: Authentication", "description": "Registration, login and session renewal."}]

AUTHENTICATION_ROUTER = APIRouter(prefix="/authentication", tags=["Identity: Authentication"])


def _session_response(account: AccountSummary, tokens: SessionTokens) -> SessionResponse:
    return SessionResponse(
        account=AccountResponse.model_validate(account, from_attributes=True),
        authentication_token=tokens.access_token,
        renewal_token=tokens.refresh_token,
    )


@AUTHENTICATION_ROUTER.post(
    "/enrollments",
    status_code=HTTP_201_CREATED,
    summary="Register a new account",
    description="Creates a guest account with a unique username and returns a session.",
    response_description="Account profile and a new access/refresh token pair.",
    responses=AUTHENTICATION_ENROLLMENTS_RESPONSES,
)
@inject
async def register_account(
    request: Request,
    body: Annotated[RegisterAccountRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[SessionResponse]:
    validate_register_account_request(request=body)
    command = RegisterAccountCommand(
        username=body.username.strip().lower(), password=body.password, profile=body.profile
    )
    account, tokens = await sender.send(request=command)
    return SuccessResponse(status=HTTP_201_CREATED, result=_session_response(account, tokens), path=request.url.path)


@AUTHENTICATION_ROUTER.post(
    "/sessions",
    status_code=HTTP_200_OK,
    summary="Authenticate an account",
    description="Checks the username and password and returns a new session.",
    response_description="Account profile and a new access/refresh token pair.",
    responses=AUTHENTICATION_SESSIONS_RESPONSES,
)
@inject
async def authenticate_account(
    request: Request,
    body: Annotated[AuthenticateAccountRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[SessionResponse]:
    validate_authenticate_account_request(request=body)
    command = AuthenticateAccountCommand(username=body.username.strip().lower(), password=body.password)
    account, tokens = await sender.send(request=command)
    return SuccessResponse(status=HTTP_200_OK, result=_session_response(account, tokens), path=request.url.path)


@AUTHENTICATION_ROUTER.put(
    "/sessions",
    status_code=HTTP_200_OK,
    summary="Renew a session",
    description="Exchanges a refresh token for a new access/refresh token pair.",
    response_description="Account profile and a new access/refresh token pair.",
    responses=SESSION_RENEWAL_RESPONSES,
)
@inject
async def renew_session(
    request: Request,
    body: Annotated[RenewSessionRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[SessionResponse]:
    validate_session_renewal_request(request=body)
    account, tokens = await sender.send(RenewSessionCommand(refresh_token=body.renewal_token))
    return SuccessResponse(status=HTTP_200_OK, result=_session_response(account, tokens), path=request.url.path)
