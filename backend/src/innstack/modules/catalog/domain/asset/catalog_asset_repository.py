from abc import ABC, abstractmethod
from uuid import UUID

from innstack.modules.catalog.domain.asset.catalog_asset import CatalogAsset


class CatalogAssetRepository(ABC):
    @abstractmethod
    async def save(self, asset: CatalogAsset) -> None: ...
    @abstractmethod
    async def find_by_id(self, asset_id: UUID) -> CatalogAsset | None: ...
