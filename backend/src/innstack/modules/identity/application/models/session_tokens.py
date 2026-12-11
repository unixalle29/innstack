from dataclasses import dataclass


@dataclass(slots=True, frozen=True)
class SessionTokens:
    access_token: str
    refresh_token: str
