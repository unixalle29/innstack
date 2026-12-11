from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime


@dataclass(slots=True, frozen=True)
class UploadSession:
    storage_key: str
    upload_url: str
    upload_headers: dict[str, str]
    expires_at: datetime


@dataclass(slots=True, frozen=True)
class StoredObject:
    size_bytes: int
    content_type: str


class CatalogAssetStorage(ABC):
    @abstractmethod
    async def presign_upload(self, storage_key: str, content_type: str) -> UploadSession: ...
    @abstractmethod
    async def stat(self, storage_key: str) -> StoredObject | None: ...
    @abstractmethod
    async def get_checksum(self, storage_key: str, algorithm: str) -> str: ...
    @abstractmethod
    async def get_download_url(self, storage_key: str) -> str: ...
    @abstractmethod
    async def delete(self, storage_key: str) -> None: ...
