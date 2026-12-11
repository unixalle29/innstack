from uuid import UUID

from innstack.modules.catalog.application.protocols.room_reader import RoomReader
from innstack.modules.favorites.application.protocols.favorite_target_acl import FavoriteTargetAcl


class CatalogFavoriteTargetAcl(FavoriteTargetAcl):
    def __init__(self, room_reader: RoomReader) -> None:
        self._room_reader = room_reader

    async def exists(self, room_id: UUID) -> bool:
        return await self._room_reader.find_by_id(room_id=room_id) is not None
