from collections.abc import AsyncIterable

from aiobotocore.session import get_session  # type: ignore[import-untyped]
from botocore.config import Config  # type: ignore[import-untyped]
from dishka import Provider, Scope, WithParents, provide, provide_all
from httpx import AsyncClient

from innstack.entrypoint.settings import Settings
from innstack.infrastructure.dadata_city_suggestion_gateway import DadataCitySuggestionGateway
from innstack.infrastructure.persistence.media.s3_catalog_asset_storage import S3CatalogAssetStorage
from innstack.infrastructure.persistence.readers.postgres_catalog_asset_reader import PostgresCatalogAssetReader
from innstack.infrastructure.persistence.readers.postgres_hotel_reader import PostgresHotelReader
from innstack.infrastructure.persistence.readers.postgres_room_reader import PostgresRoomReader
from innstack.infrastructure.persistence.repositories.postgres_catalog_asset_repository import (
    PostgresCatalogAssetRepository,
)
from innstack.infrastructure.persistence.repositories.postgres_hotel_repository import PostgresHotelRepository
from innstack.infrastructure.persistence.repositories.postgres_room_repository import PostgresRoomRepository
from innstack.modules.catalog.application.protocols.catalog_asset_storage import CatalogAssetStorage
from innstack.modules.catalog.application.protocols.city_suggestion_gateway import CitySuggestionGateway


class HttpCatalogModuleProvider(Provider):
    sql_readers = provide_all(
        WithParents[PostgresCatalogAssetReader],
        WithParents[PostgresHotelReader],
        WithParents[PostgresRoomReader],
        scope=Scope.REQUEST,
    )
    sql_repositories = provide_all(
        WithParents[PostgresCatalogAssetRepository],
        WithParents[PostgresHotelRepository],
        WithParents[PostgresRoomRepository],
        scope=Scope.REQUEST,
    )

    @provide(scope=Scope.APP, provides=CitySuggestionGateway)
    def city_suggestion_gateway(self, client: AsyncClient, config: Settings) -> CitySuggestionGateway:
        return DadataCitySuggestionGateway(client=client, config=config)

    @provide(scope=Scope.APP, provides=CatalogAssetStorage)
    async def catalog_asset_storage(self, config: Settings) -> AsyncIterable[CatalogAssetStorage]:
        session = get_session()
        async with session.create_client(
            "s3",
            endpoint_url=config.media_storage.endpoint_url,
            aws_access_key_id=config.media_storage.access_key,
            aws_secret_access_key=config.media_storage.secret_key,
            region_name=config.media_storage.region,
            config=Config(signature_version="s3v4"),
        ) as client:
            yield S3CatalogAssetStorage(client=client, config=config)
