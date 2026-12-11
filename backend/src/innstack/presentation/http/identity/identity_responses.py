from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from innstack import AccountRole


class AccountProfileResponse(BaseModel):
    last_name: str = Field(serialization_alias="lastName", description="Last name.")
    first_name: str = Field(serialization_alias="firstName", description="First name.")
    middle_name: str = Field(serialization_alias="middleName", description="Middle name.")
    phone: str = Field(description="Contact phone number.")
    age: int = Field(description="Guest age.")


class AccountResponse(BaseModel):
    id: UUID = Field(description="Unique account identifier.")
    username: str = Field(description="Account username.")
    role: AccountRole = Field(description="Account role.")
    profile: AccountProfileResponse = Field(description="Guest profile.")
    created_at: datetime = Field(serialization_alias="createdAt", description="Account creation timestamp.")
    updated_at: datetime = Field(serialization_alias="updatedAt", description="Last account update timestamp.")


class AccountListResponse(BaseModel):
    items: list[AccountResponse] = Field(description="Accounts page.")
    total: int = Field(description="Total number of accounts.")
    limit: int = Field(description="Page size.")
    offset: int = Field(description="Page offset.")


class SessionResponse(BaseModel):
    account: AccountResponse = Field(description="Authenticated account profile.")
    authentication_token: str = Field(serialization_alias="authenticationToken", description="Bearer access token.")
    renewal_token: str = Field(serialization_alias="renewalToken", description="Refresh token.")
