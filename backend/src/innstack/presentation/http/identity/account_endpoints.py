from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Body, Depends, Path, Query, Request
from starlette.status import HTTP_200_OK

from innstack import AccountRole, PageRequest, UseCaseBus
from innstack.modules.identity.application.commands.update_account_profile import UpdateAccountProfileCommand
from innstack.modules.identity.application.commands.update_account_role import UpdateAccountRoleCommand
from innstack.modules.identity.application.commands.update_password import UpdatePasswordCommand
from innstack.modules.identity.application.models.account_summary import AccountFilters
from innstack.modules.identity.application.queries.get_account import GetAccountQuery
from innstack.modules.identity.application.queries.get_accounts import GetAccountsQuery
from innstack.modules.identity.application.queries.get_authenticated_account import GetAuthenticatedAccountQuery
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.identity.identity_openapi_responses import (
    ACCOUNT_ITEM_RESPONSES,
    ACCOUNT_LIST_RESPONSES,
    ACCOUNT_PASSWORD_UPDATE_RESPONSES,
    ACCOUNT_PROFILE_UPDATE_RESPONSES,
    ACCOUNT_ROLE_UPDATE_RESPONSES,
    AUTHENTICATED_ACCOUNT_RESPONSES,
)
from innstack.presentation.http.identity.identity_request_validators import (
    validate_update_account_profile_request,
    validate_update_password_request,
)
from innstack.presentation.http.identity.identity_requests import (
    UpdateAccountProfileRequest,
    UpdateAccountRoleRequest,
    UpdatePasswordRequest,
)
from innstack.presentation.http.identity.identity_responses import AccountListResponse, AccountResponse

TAGS = [
    {
        "name": "Identity: Accounts",
        "description": "Authenticated account profile and password management.",
    }
]

ACCOUNT_ROUTER = APIRouter(
    prefix="/accounts",
    tags=["Identity: Accounts"],
    dependencies=[Depends(BEARER_AUTH_SCHEME)],
)


@ACCOUNT_ROUTER.get(
    "/me",
    status_code=HTTP_200_OK,
    summary="Get the authenticated account",
    description="Returns the profile of the account identified by the Bearer token.",
    response_description="Authenticated account profile.",
    responses=AUTHENTICATED_ACCOUNT_RESPONSES,
)
@inject
async def get_authenticated_account(
    request: Request,
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[AccountResponse]:
    account = await sender.send(request=GetAuthenticatedAccountQuery())
    result = AccountResponse.model_validate(account, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ACCOUNT_ROUTER.patch(
    "/me",
    status_code=HTTP_200_OK,
    summary="Update the account profile",
    description="Updates the guest profile fields of the authenticated account.",
    response_description="Updated account profile.",
    responses=ACCOUNT_PROFILE_UPDATE_RESPONSES,
)
@inject
async def update_account_profile(
    request: Request,
    body: Annotated[UpdateAccountProfileRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[AccountResponse]:
    validate_update_account_profile_request(request=body)
    command = UpdateAccountProfileCommand(profile=body.profile)
    account = await sender.send(request=command)
    result = AccountResponse.model_validate(account, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ACCOUNT_ROUTER.patch(
    "/me/password",
    status_code=HTTP_200_OK,
    summary="Update the account password",
    description="Changes the password after verifying the current password.",
    response_description="Account profile after the password update.",
    responses=ACCOUNT_PASSWORD_UPDATE_RESPONSES,
)
@inject
async def update_password(
    request: Request,
    body: Annotated[UpdatePasswordRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[AccountResponse]:
    validate_update_password_request(request=body)
    command = UpdatePasswordCommand(old_password=body.old_password, new_password=body.new_password)
    account = await sender.send(request=command)
    result = AccountResponse.model_validate(account, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ACCOUNT_ROUTER.get(
    "",
    status_code=HTTP_200_OK,
    summary="List accounts",
    description="Returns a paginated list of accounts. Available only to administrators.",
    response_description="Accounts page.",
    responses=ACCOUNT_LIST_RESPONSES,
)
@inject
async def list_accounts(
    request: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
    role: Annotated[AccountRole | None, Query()] = None,
) -> SuccessResponse[AccountListResponse]:
    accounts = await sender.send(GetAccountsQuery(filters=AccountFilters(role=role), pagination=pagination))
    items = [AccountResponse.model_validate(account, from_attributes=True) for account in accounts.items]
    result = AccountListResponse(items=items, total=accounts.total, limit=pagination.limit, offset=pagination.offset)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ACCOUNT_ROUTER.get(
    "/{account_id}",
    status_code=HTTP_200_OK,
    summary="Get an account",
    description="Returns an account by identifier. Available to the account owner or an administrator.",
    response_description="Account details.",
    responses=ACCOUNT_ITEM_RESPONSES,
)
@inject
async def get_account(
    request: Request,
    account_id: Annotated[UUID, Path(description="Account identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[AccountResponse]:
    account = await sender.send(GetAccountQuery(account_id=account_id))
    result = AccountResponse.model_validate(account, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ACCOUNT_ROUTER.patch(
    "/{account_id}/role",
    status_code=HTTP_200_OK,
    summary="Update an account role",
    description="Changes the role of an account. Available only to administrators; own role cannot be changed.",
    response_description="Updated account.",
    responses=ACCOUNT_ROLE_UPDATE_RESPONSES,
)
@inject
async def update_account_role(
    request: Request,
    account_id: Annotated[UUID, Path(description="Account identifier.")],
    body: Annotated[UpdateAccountRoleRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[AccountResponse]:
    account = await sender.send(UpdateAccountRoleCommand(account_id=account_id, role=body.role))
    result = AccountResponse.model_validate(account, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)
