import hashlib
from datetime import datetime, timedelta, timezone
from typing import cast

from aiobotocore.client import AioBaseClient  # type: ignore[import-untyped]
from botocore.exceptions import BotoCoreError, ClientError  # type: ignore[import-untyped]

from innstack.entrypoint.settings import Settings
from innstack.modules.catalog.application.protocols.catalog_asset_storage import (
    CatalogAssetStorage,
    StoredObject,
    UploadSession,
)

NOT_FOUND_ERROR_CODES = {"404", "NoSuchKey", "NotFound"}
CHECKSUM_CHUNK_SIZE = 1024 * 1024


class S3CatalogAssetStorage(CatalogAssetStorage):
    def __init__(self, client: AioBaseClient, config: Settings) -> None:
        self._client = client
        self._bucket = config.media_storage.bucket
        self._expires_in = int(config.media_storage.download_url_ttl_seconds)

    async def presign_upload(self, storage_key: str, content_type: str) -> UploadSession:
        params = {"Bucket": self._bucket, "Key": storage_key, "ContentType": content_type}
        try:
            upload_url = cast(
                "str",
                await self._client.generate_presigned_url("put_object", Params=params, ExpiresIn=self._expires_in),
            )
        except BotoCoreError as error:
            raise RuntimeError("Upload URL generation failed") from error

        return UploadSession(
            storage_key=storage_key,
            upload_url=upload_url,
            upload_headers={"Content-Type": content_type},
            expires_at=datetime.now(tz=timezone.utc) + timedelta(seconds=self._expires_in),
        )

    async def stat(self, storage_key: str) -> StoredObject | None:
        try:
            response = await self._client.head_object(Bucket=self._bucket, Key=storage_key)
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") in NOT_FOUND_ERROR_CODES:
                return None
            raise

        return StoredObject(
            size_bytes=int(response["ContentLength"]),
            content_type=str(response.get("ContentType") or ""),
        )

    async def get_checksum(self, storage_key: str, algorithm: str) -> str:
        digest = hashlib.new(algorithm)
        try:
            response = await self._client.get_object(Bucket=self._bucket, Key=storage_key)
            body = response["Body"]
            try:
                async for chunk in body.iter_chunks(chunk_size=CHECKSUM_CHUNK_SIZE):
                    digest.update(chunk)
            finally:
                await body.aclose()
        except BotoCoreError as error:
            raise RuntimeError("Checksum read failed") from error
        return digest.hexdigest()

    async def get_download_url(self, storage_key: str) -> str:
        return cast(
            "str",
            await self._client.generate_presigned_url(
                "get_object",
                Params={"Bucket": self._bucket, "Key": storage_key},
                ExpiresIn=self._expires_in,
            ),
        )

    async def delete(self, storage_key: str) -> None:
        try:
            await self._client.delete_object(Bucket=self._bucket, Key=storage_key)
        except BotoCoreError as error:
            raise RuntimeError("Object deletion failed") from error
