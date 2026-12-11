from dataclasses import dataclass
from typing import TYPE_CHECKING
from uuid import UUID

from innstack import DomainEvent
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import CatalogAssetTargetType

if TYPE_CHECKING:
    from innstack.modules.catalog.domain.asset.catalog_asset import CatalogAsset


@dataclass(slots=True, frozen=True)
class CatalogAssetReserved(DomainEvent):
    id: UUID
    target_type: CatalogAssetTargetType
    target_id: UUID
    storage_key: str

    @staticmethod
    def from_aggregate(asset: "CatalogAsset") -> "CatalogAssetReserved":
        return CatalogAssetReserved(
            id=asset.id,
            target_type=asset.target.target_type,
            target_id=asset.target.target_id,
            storage_key=asset.file.storage_key,
        )


@dataclass(slots=True, frozen=True)
class CatalogAssetAvailable(DomainEvent):
    id: UUID
    target_type: CatalogAssetTargetType
    target_id: UUID
    storage_key: str

    @staticmethod
    def from_aggregate(asset: "CatalogAsset") -> "CatalogAssetAvailable":
        return CatalogAssetAvailable(
            id=asset.id,
            target_type=asset.target.target_type,
            target_id=asset.target.target_id,
            storage_key=asset.file.storage_key,
        )


@dataclass(slots=True, frozen=True)
class CatalogAssetDeleted(DomainEvent):
    id: UUID
    target_type: CatalogAssetTargetType
    target_id: UUID
    storage_key: str

    @staticmethod
    def from_aggregate(asset: "CatalogAsset") -> "CatalogAssetDeleted":
        return CatalogAssetDeleted(
            id=asset.id,
            target_type=asset.target.target_type,
            target_id=asset.target.target_id,
            storage_key=asset.file.storage_key,
        )
