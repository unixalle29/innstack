import asyncio

from bcrypt import checkpw, gensalt, hashpw

from innstack.modules.identity.application.protocols.password_hasher import PasswordHasher


class BcryptPasswordHasher(PasswordHasher):
    async def hash(self, raw_password: str) -> str:
        hashed_password: bytes = await asyncio.to_thread(hashpw, raw_password.encode(), gensalt())
        return hashed_password.decode()

    async def verify(self, raw_password: str, hashed_password: str) -> bool:
        return await asyncio.to_thread(checkpw, raw_password.encode(), hashed_password.encode())
