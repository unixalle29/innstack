from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetStatus,
    CatalogAssetTargetType,
)


class CatalogAssetTargetResponse(BaseModel):
    target_type: CatalogAssetTargetType = Field(
        serialization_alias="targetType",
        description="Hotel or room target type.",
    )
    target_id: UUID = Field(serialization_alias="targetId", description="Hotel or room identifier.")


class CatalogAssetFileResponse(BaseModel):
    name: str = Field(description="Original file name.")
    content_type: str = Field(serialization_alias="contentType", description="MIME content type.")
    size_bytes: int = Field(serialization_alias="sizeBytes", description="File size in bytes.")
    checksum_algorithm: str = Field(serialization_alias="checksumAlgorithm", description="Checksum algorithm.")
    checksum_value: str = Field(serialization_alias="checksumValue", description="File checksum.")
    storage_key: str = Field(serialization_alias="storageKey", description="Storage object key.")


class CatalogAssetResponse(BaseModel):
    id: UUID = Field(description="Asset identifier.")
    target: CatalogAssetTargetResponse = Field(description="Asset target.")
    file: CatalogAssetFileResponse = Field(description="File metadata.")
    status: CatalogAssetStatus = Field(description="Asset status.")
    created_at: datetime = Field(serialization_alias="createdAt", description="Creation timestamp.")
    updated_at: datetime = Field(serialization_alias="updatedAt", description="Last update timestamp.")


class CatalogAssetListResponse(BaseModel):
    items: list[CatalogAssetResponse] = Field(description="Assets page.")
    total: int = Field(description="Total number of assets.")
    limit: int = Field(description="Page size.")
    offset: int = Field(description="Page offset.")


class CatalogAssetDownloadResponse(BaseModel):
    url: str = Field(description="Presigned download URL.")


class CatalogAssetUploadReservationResponse(BaseModel):
    asset: CatalogAssetResponse = Field(description="Reserved catalog asset.")
    upload_url: str = Field(serialization_alias="uploadUrl", description="Presigned upload URL.")
    upload_headers: dict[str, str] = Field(serialization_alias="uploadHeaders", description="Upload headers.")
    expires_at: datetime = Field(serialization_alias="expiresAt", description="Upload URL expiration.")
