from abc import ABC, abstractmethod


class PasswordHasher(ABC):
    @abstractmethod
    async def hash(self, raw_password: str) -> str: ...

    @abstractmethod
    async def verify(self, raw_password: str, hashed_password: str) -> bool: ...
