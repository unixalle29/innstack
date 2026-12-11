from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.sql.operators import eq

from innstack.modules.catalog.domain.asset.catalog_asset import CatalogAsset
from innstack.modules.catalog.domain.asset.catalog_asset_repository import CatalogAssetRepository


class PostgresCatalogAssetRepository(CatalogAssetRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, asset: CatalogAsset) -> None:
        self._session.add(asset)
        await self._session.flush()

    async def find_by_id(self, asset_id: UUID) -> CatalogAsset | None:
        stmt = select(CatalogAsset).where(eq(CatalogAsset.id, asset_id))  # type: ignore[call-overload]
        result = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._reconstitute(result) if result else None

    def _reconstitute(self, entity: CatalogAsset) -> CatalogAsset:
        object.__setattr__(entity, "domain_events", [])
        return entity
