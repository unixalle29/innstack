from dataclasses import dataclass
from pathlib import Path
from uuid import uuid4

from innstack import (
    AccountRole,
    BusinessError,
    DomainEventPublisher,
    FailureKind,
    PrincipalProvider,
    UnitOfWork,
    UseCase,
    UseCaseHandler,
)
from innstack.modules.catalog.application.models.catalog_asset_summary import CatalogAssetUploadReservation
from innstack.modules.catalog.application.protocols.catalog_asset_reader import CatalogAssetReader
from innstack.modules.catalog.application.protocols.catalog_asset_storage import CatalogAssetStorage
from innstack.modules.catalog.application.protocols.hotel_reader import HotelReader
from innstack.modules.catalog.application.protocols.room_reader import RoomReader
from innstack.modules.catalog.domain.asset.catalog_asset import CatalogAsset
from innstack.modules.catalog.domain.asset.catalog_asset_repository import CatalogAssetRepository
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetTarget,
    CatalogAssetTargetType,
    CatalogAssetUploadFile,
)


def build_storage_key(target: CatalogAssetTarget, file: CatalogAssetUploadFile) -> str:
    suffix = Path(file.name).suffix.lower()
    return f"{target.target_type.value}s/{target.target_id}/{uuid4()}{suffix}"


@dataclass(slots=True, frozen=True)
class ReserveAssetCommand(UseCase[CatalogAssetUploadReservation]):
    target: CatalogAssetTarget
    file: CatalogAssetUploadFile


class ReserveAssetHandler(UseCaseHandler[ReserveAssetCommand, CatalogAssetUploadReservation]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        hotel_reader: HotelReader,
        room_reader: RoomReader,
        asset_repository: CatalogAssetRepository,
        asset_reader: CatalogAssetReader,
        asset_storage: CatalogAssetStorage,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._hotel_reader = hotel_reader
        self._room_reader = room_reader
        self._asset_repository = asset_repository
        self._asset_reader = asset_reader
        self._asset_storage = asset_storage
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: ReserveAssetCommand) -> CatalogAssetUploadReservation:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        target = request.target
        target_exists = (
            await self._hotel_reader.find_by_id(hotel_id=target.target_id) is not None
            if target.target_type is CatalogAssetTargetType.HOTEL
            else await self._room_reader.find_by_id(room_id=target.target_id) is not None
        )
        if not target_exists:
            message = f"Catalog asset target '{target.target_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        storage_key = build_storage_key(target=target, file=request.file)
        upload = await self._asset_storage.presign_upload(
            storage_key=storage_key, content_type=request.file.content_type
        )

        asset = CatalogAsset.reserve(target=target, file=request.file, storage_key=storage_key)
        await self._asset_repository.save(asset=asset)
        for notification in asset.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._asset_reader.find_by_id(asset_id=asset.id)
        if summary is None:
            message = f"Catalog asset '{asset.id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        return CatalogAssetUploadReservation(summary, upload.upload_url, upload.upload_headers, upload.expires_at)
