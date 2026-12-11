from abc import ABC, abstractmethod
from uuid import UUID


class FavoriteTargetAcl(ABC):
    @abstractmethod
    async def exists(self, room_id: UUID) -> bool: ...
