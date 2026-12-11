from dataclasses import dataclass, field

from innstack import PageRequest, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.catalog_asset_summary import CatalogAssets
from innstack.modules.catalog.application.protocols.catalog_asset_reader import CatalogAssetReader
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import CatalogAssetTarget


@dataclass(slots=True, frozen=True)
class GetCatalogAssetsByTargetQuery(UseCase[CatalogAssets]):
    target: CatalogAssetTarget
    pagination: PageRequest = field(default_factory=PageRequest)


class GetCatalogAssetsByTargetHandler(UseCaseHandler[GetCatalogAssetsByTargetQuery, CatalogAssets]):
    def __init__(self, identity_provider: PrincipalProvider, asset_reader: CatalogAssetReader) -> None:
        self._identity_provider = identity_provider
        self._asset_reader = asset_reader

    async def execute(self, request: GetCatalogAssetsByTargetQuery) -> CatalogAssets:
        self._identity_provider.get_principal()
        return await self._asset_reader.list_by_target(target=request.target, pagination=request.pagination)
