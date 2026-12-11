from dataclasses import dataclass
from uuid import UUID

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
from innstack.modules.catalog.application.models.catalog_asset_summary import CatalogAssetSummary
from innstack.modules.catalog.application.protocols.catalog_asset_reader import CatalogAssetReader
from innstack.modules.catalog.application.protocols.catalog_asset_storage import CatalogAssetStorage
from innstack.modules.catalog.domain.asset.catalog_asset_repository import CatalogAssetRepository
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import CatalogAssetStatus


@dataclass(slots=True, frozen=True)
class CompleteAssetCommand(UseCase[CatalogAssetSummary]):
    asset_id: UUID


class CompleteAssetHandler(UseCaseHandler[CompleteAssetCommand, CatalogAssetSummary]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        asset_repository: CatalogAssetRepository,
        asset_reader: CatalogAssetReader,
        asset_storage: CatalogAssetStorage,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._asset_repository = asset_repository
        self._asset_reader = asset_reader
        self._asset_storage = asset_storage
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: CompleteAssetCommand) -> CatalogAssetSummary:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        asset = await self._asset_repository.find_by_id(asset_id=request.asset_id)
        if asset is None or asset.status is not CatalogAssetStatus.PENDING:
            message = f"Catalog asset '{request.asset_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        stored = await self._asset_storage.stat(storage_key=asset.file.storage_key)
        if stored is None:
            message = "Uploaded media object not found"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        if stored.size_bytes != asset.file.size_bytes:
            message = "Uploaded media size does not match"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        if stored.content_type != asset.file.content_type:
            message = "Uploaded media content type does not match"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        uploaded_checksum = await self._asset_storage.get_checksum(
            storage_key=asset.file.storage_key, algorithm=asset.file.checksum_algorithm
        )
        if uploaded_checksum.lower() != asset.file.checksum_value.lower():
            message = "Uploaded media checksum does not match"
            raise BusinessError(error_message=message, error_type=FailureKind.CONFLICT)

        asset.mark_available()
        await self._asset_repository.save(asset=asset)
        for notification in asset.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()

        summary = await self._asset_reader.find_by_id(asset_id=asset.id)
        if summary is None:
            message = f"Catalog asset '{asset.id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)
        return summary
