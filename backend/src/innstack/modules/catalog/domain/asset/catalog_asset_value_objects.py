from dataclasses import dataclass
from enum import Enum
from uuid import UUID


class CatalogAssetTargetType(str, Enum):
    HOTEL = "hotel"
    ROOM = "room"


class CatalogAssetStatus(str, Enum):
    PENDING = "pending"
    AVAILABLE = "available"
    DELETED = "deleted"


@dataclass(frozen=True, slots=True)
class CatalogAssetTarget:
    target_type: CatalogAssetTargetType
    target_id: UUID


@dataclass(frozen=True, slots=True)
class CatalogAssetFile:
    name: str
    content_type: str
    size_bytes: int
    checksum_algorithm: str
    checksum_value: str
    storage_key: str


@dataclass(frozen=True, slots=True)
class CatalogAssetUploadFile:
    name: str
    content_type: str
    size_bytes: int
    checksum_algorithm: str
    checksum_value: str
