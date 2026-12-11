from pydantic import BaseModel, Field

from innstack import AccountRole
from innstack.modules.identity.domain.account.account_value_objects import GuestProfile


class RegisterAccountRequest(BaseModel):
    username: str = Field(min_length=3, max_length=24, description="Unique login username.")
    password: str = Field(min_length=8, max_length=72, description="Raw password, 8 to 72 characters.")
    profile: GuestProfile = Field(description="Guest profile.")


class AuthenticateAccountRequest(BaseModel):
    username: str = Field(min_length=1, max_length=24, description="Account username.")
    password: str = Field(min_length=1, max_length=72, description="Raw account password.")


class RenewSessionRequest(BaseModel):
    renewal_token: str = Field(
        alias="renewalToken",
        min_length=1,
        max_length=4096,
        description="Refresh token issued during authentication or session renewal.",
    )


class UpdateAccountProfileRequest(BaseModel):
    profile: GuestProfile = Field(description="Guest profile.")


class UpdatePasswordRequest(BaseModel):
    old_password: str = Field(alias="oldPassword", min_length=1, max_length=72, description="Current password.")
    new_password: str = Field(alias="newPassword", min_length=8, max_length=72, description="New password.")


class UpdateAccountRoleRequest(BaseModel):
    role: AccountRole = Field(description="New account role.")
