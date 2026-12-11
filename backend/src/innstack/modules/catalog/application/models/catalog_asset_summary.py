from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetFile,
    CatalogAssetStatus,
    CatalogAssetTarget,
)


@dataclass(slots=True, frozen=True)
class CatalogAssetSummary:
    id: UUID
    target: CatalogAssetTarget
    file: CatalogAssetFile
    status: CatalogAssetStatus
    created_at: datetime
    updated_at: datetime


@dataclass(slots=True, frozen=True)
class CatalogAssets:
    items: tuple[CatalogAssetSummary, ...]
    total: int


@dataclass(slots=True, frozen=True)
class CatalogAssetUploadReservation:
    asset: CatalogAssetSummary
    upload_url: str
    upload_headers: dict[str, str]
    expires_at: datetime
