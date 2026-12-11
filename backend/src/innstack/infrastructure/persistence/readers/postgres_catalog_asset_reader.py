from typing import Any
from uuid import UUID

from sqlalchemy import Row, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.operators import eq

from innstack import PageRequest
from innstack.infrastructure.persistence.database_schema import CATALOG_ASSETS_TABLE
from innstack.modules.catalog.application.models.catalog_asset_summary import CatalogAssets, CatalogAssetSummary
from innstack.modules.catalog.application.protocols.catalog_asset_reader import CatalogAssetReader
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import (
    CatalogAssetFile,
    CatalogAssetStatus,
    CatalogAssetTarget,
    CatalogAssetTargetType,
)


class PostgresCatalogAssetReader(CatalogAssetReader):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _to_summary(self, row: Row[Any]) -> CatalogAssetSummary:
        return CatalogAssetSummary(
            id=row.id,
            target=CatalogAssetTarget(
                target_type=CatalogAssetTargetType(row.target_type),
                target_id=row.target_id,
            ),
            file=CatalogAssetFile(
                name=row.file_name,
                content_type=row.content_type,
                size_bytes=row.size_bytes,
                checksum_algorithm=row.checksum_algorithm,
                checksum_value=row.checksum_value,
                storage_key=row.storage_key,
            ),
            status=CatalogAssetStatus(row.status),
            created_at=row.created_at,
            updated_at=row.updated_at,
        )

    async def find_by_id(self, asset_id: UUID) -> CatalogAssetSummary | None:
        stmt = select(CATALOG_ASSETS_TABLE).where(eq(CATALOG_ASSETS_TABLE.c.id, asset_id))
        row = (await self._session.execute(stmt)).first()
        return self._to_summary(row) if row else None

    async def list_by_target(self, target: CatalogAssetTarget, pagination: PageRequest) -> CatalogAssets:
        conditions = (
            eq(CATALOG_ASSETS_TABLE.c.target_type, target.target_type),
            eq(CATALOG_ASSETS_TABLE.c.target_id, target.target_id),
            eq(CATALOG_ASSETS_TABLE.c.status, CatalogAssetStatus.AVAILABLE),
        )
        stmt = select(CATALOG_ASSETS_TABLE).where(*conditions)
        count_stmt = select(func.count()).select_from(CATALOG_ASSETS_TABLE).where(*conditions)
        stmt = stmt.order_by(CATALOG_ASSETS_TABLE.c.created_at.asc())
        stmt = stmt.offset(pagination.offset).limit(pagination.limit)
        rows = (await self._session.execute(stmt)).all()
        total = (await self._session.execute(count_stmt)).scalar_one()
        return CatalogAssets(items=tuple(self._to_summary(row) for row in rows), total=total)
