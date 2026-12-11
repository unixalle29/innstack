from dataclasses import dataclass, field
from uuid import UUID, uuid4

from innstack import AggregateRoot
from innstack.modules.catalog.domain.asset.catalog_asset_events import (
    CatalogAssetAvailable,
    CatalogAssetDeleted,
    CatalogAssetReserved,
)
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetFile,
    CatalogAssetStatus,
    CatalogAssetTarget,
    CatalogAssetUploadFile,
)


@dataclass(kw_only=True)
class CatalogAsset(AggregateRoot[UUID]):
    id: UUID = field(default_factory=uuid4)
    target: CatalogAssetTarget
    file: CatalogAssetFile
    status: CatalogAssetStatus = field(default=CatalogAssetStatus.PENDING)

    def mark_available(self) -> None:
        if self.status is not CatalogAssetStatus.PENDING:
            return

        self.status = CatalogAssetStatus.AVAILABLE
        self.record_domain_event(event=CatalogAssetAvailable.from_aggregate(self))

    def delete(self) -> None:
        if self.status is CatalogAssetStatus.DELETED:
            return

        self.status = CatalogAssetStatus.DELETED
        self.record_domain_event(event=CatalogAssetDeleted.from_aggregate(self))

    @staticmethod
    def reserve(*, target: CatalogAssetTarget, file: CatalogAssetUploadFile, storage_key: str) -> "CatalogAsset":
        asset = CatalogAsset(
            target=target,
            file=CatalogAssetFile(
                name=file.name,
                content_type=file.content_type,
                size_bytes=file.size_bytes,
                checksum_algorithm=file.checksum_algorithm,
                checksum_value=file.checksum_value,
                storage_key=storage_key,
            ),
        )
        asset.record_domain_event(event=CatalogAssetReserved.from_aggregate(asset))
        return asset
