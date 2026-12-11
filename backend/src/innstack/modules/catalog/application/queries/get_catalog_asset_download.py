from dataclasses import dataclass
from uuid import UUID

from innstack import BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.protocols.catalog_asset_storage import CatalogAssetStorage
from innstack.modules.catalog.domain.asset.catalog_asset_repository import CatalogAssetRepository
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import CatalogAssetStatus


@dataclass(slots=True, frozen=True)
class GetCatalogAssetDownloadQuery(UseCase[str]):
    asset_id: UUID


class GetCatalogAssetDownloadHandler(UseCaseHandler[GetCatalogAssetDownloadQuery, str]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        asset_repository: CatalogAssetRepository,
        asset_storage: CatalogAssetStorage,
    ) -> None:
        self._identity_provider = identity_provider
        self._asset_repository = asset_repository
        self._asset_storage = asset_storage

    async def execute(self, request: GetCatalogAssetDownloadQuery) -> str:
        self._identity_provider.get_principal()
        asset = await self._asset_repository.find_by_id(asset_id=request.asset_id)

        if asset is None or asset.status is CatalogAssetStatus.DELETED:
            message = f"Catalog asset '{request.asset_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        if asset.status is not CatalogAssetStatus.AVAILABLE:
            message = f"Catalog asset '{request.asset_id}' is not available"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        return await self._asset_storage.get_download_url(storage_key=asset.file.storage_key)
