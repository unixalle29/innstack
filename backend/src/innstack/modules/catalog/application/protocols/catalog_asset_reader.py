from abc import ABC, abstractmethod
from uuid import UUID

from innstack import PageRequest
from innstack.modules.catalog.application.models.catalog_asset_summary import CatalogAssets, CatalogAssetSummary
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import CatalogAssetTarget


class CatalogAssetReader(ABC):
    @abstractmethod
    async def find_by_id(self, asset_id: UUID) -> CatalogAssetSummary | None: ...
    @abstractmethod
    async def list_by_target(
        self,
        target: CatalogAssetTarget,
        pagination: PageRequest,
    ) -> CatalogAssets: ...
