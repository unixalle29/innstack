from dishka import Provider, Scope, WithParents, provide, provide_all

from innstack.infrastructure.catalog_favorite_target_acl import CatalogFavoriteTargetAcl
from innstack.infrastructure.persistence.readers.postgres_favorite_reader import PostgresFavoriteReader
from innstack.infrastructure.persistence.repositories.postgres_favorite_repository import (
    PostgresFavoriteRepository,
)
from innstack.modules.catalog.application.protocols.room_reader import RoomReader
from innstack.modules.favorites.application.protocols.favorite_target_acl import FavoriteTargetAcl


class HttpFavoritesModuleProvider(Provider):
    sql_readers = provide_all(WithParents[PostgresFavoriteReader], scope=Scope.REQUEST)
    sql_repositories = provide_all(WithParents[PostgresFavoriteRepository], scope=Scope.REQUEST)

    @provide(scope=Scope.REQUEST, provides=FavoriteTargetAcl)
    def favorite_target_acl(self, room_reader: RoomReader) -> FavoriteTargetAcl:
        return CatalogFavoriteTargetAcl(room_reader=room_reader)
