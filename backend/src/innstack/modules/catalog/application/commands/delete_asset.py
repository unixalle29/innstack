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
from innstack.modules.catalog.application.protocols.catalog_asset_storage import CatalogAssetStorage
from innstack.modules.catalog.domain.asset.catalog_asset_repository import CatalogAssetRepository
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import CatalogAssetStatus


@dataclass(slots=True, frozen=True)
class DeleteAssetCommand(UseCase[None]):
    asset_id: UUID


class DeleteAssetHandler(UseCaseHandler[DeleteAssetCommand, None]):
    def __init__(
        self,
        *,
        identity_provider: PrincipalProvider,
        asset_repository: CatalogAssetRepository,
        asset_storage: CatalogAssetStorage,
        transaction_manager: UnitOfWork,
        publisher: DomainEventPublisher,
    ) -> None:
        self._identity_provider = identity_provider
        self._asset_repository = asset_repository
        self._asset_storage = asset_storage
        self._transaction_manager = transaction_manager
        self._publisher = publisher

    async def execute(self, request: DeleteAssetCommand) -> None:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        asset = await self._asset_repository.find_by_id(asset_id=request.asset_id)
        if asset is None or asset.status is CatalogAssetStatus.DELETED:
            message = f"Catalog asset '{request.asset_id}' not found"
            raise BusinessError(error_message=message, error_type=FailureKind.NOT_FOUND)

        asset.delete()
        await self._asset_storage.delete(storage_key=asset.file.storage_key)
        await self._asset_repository.save(asset=asset)
        for notification in asset.pull_domain_events():
            await self._publisher.publish(notification=notification)
        await self._transaction_manager.commit()
