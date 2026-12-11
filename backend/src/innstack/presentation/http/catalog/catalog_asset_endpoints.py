from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Body, Depends, Path, Query, Request
from starlette.status import HTTP_200_OK, HTTP_201_CREATED

from innstack import PageRequest, UseCaseBus
from innstack.modules.catalog.application.commands.complete_asset import (
    CompleteAssetCommand,
)
from innstack.modules.catalog.application.commands.delete_asset import DeleteAssetCommand
from innstack.modules.catalog.application.commands.reserve_asset import (
    ReserveAssetCommand,
)
from innstack.modules.catalog.application.queries.get_catalog_asset_download import GetCatalogAssetDownloadQuery
from innstack.modules.catalog.application.queries.get_catalog_assets import GetCatalogAssetsByTargetQuery
from innstack.modules.catalog.domain.asset.catalog_asset_value_objects import CatalogAssetTarget, CatalogAssetTargetType
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.catalog.catalog_asset_responses import (
    CatalogAssetDownloadResponse,
    CatalogAssetListResponse,
    CatalogAssetResponse,
    CatalogAssetUploadReservationResponse,
)
from innstack.presentation.http.catalog.catalog_openapi_responses import (
    CATALOG_ASSET_DOWNLOAD_RESPONSES,
    CATALOG_ASSET_READ_RESPONSES,
    CATALOG_ASSET_WRITE_RESPONSES,
)
from innstack.presentation.http.catalog.catalog_request_validators import (
    validate_reserve_catalog_asset_upload_request,
)
from innstack.presentation.http.catalog.catalog_requests import ReserveCatalogAssetUploadRequest

TAGS = [{"name": "Catalog: Assets", "description": "Hotel and room assets."}]

CATALOG_ASSET_ROUTER = APIRouter(
    prefix="/catalog/assets",
    tags=["Catalog: Assets"],
    dependencies=[Depends(BEARER_AUTH_SCHEME)],
)


@CATALOG_ASSET_ROUTER.get(
    "",
    status_code=HTTP_200_OK,
    summary="List catalog assets",
    description="Returns available assets for a hotel or room.",
    response_description="Paginated catalog assets.",
    responses=CATALOG_ASSET_READ_RESPONSES,
)
@inject
async def list_catalog_assets(
    r: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
    target_type: Annotated[CatalogAssetTargetType, Query(description="Asset target type.")],
    target_id: Annotated[UUID, Query(description="Hotel or room identifier.")],
) -> SuccessResponse[CatalogAssetListResponse]:
    assets = await sender.send(
        GetCatalogAssetsByTargetQuery(
            target=CatalogAssetTarget(target_type=target_type, target_id=target_id),
            pagination=pagination,
        )
    )
    items = [CatalogAssetResponse.model_validate(asset, from_attributes=True) for asset in assets.items]
    result = CatalogAssetListResponse(items=items, total=assets.total, limit=pagination.limit, offset=pagination.offset)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@CATALOG_ASSET_ROUTER.get(
    "/{asset_id}/download",
    status_code=HTTP_200_OK,
    summary="Get a catalog asset download URL",
    description="Returns a presigned download URL for an available catalog asset.",
    response_description="Presigned download URL.",
    responses=CATALOG_ASSET_DOWNLOAD_RESPONSES,
)
@inject
async def get_catalog_asset_download(
    r: Request,
    asset_id: Annotated[UUID, Path(description="Catalog asset identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogAssetDownloadResponse]:
    url = await sender.send(GetCatalogAssetDownloadQuery(asset_id=asset_id))
    return SuccessResponse(status=HTTP_200_OK, result=CatalogAssetDownloadResponse(url=url), path=r.url.path)


@CATALOG_ASSET_ROUTER.post(
    "",
    status_code=HTTP_201_CREATED,
    summary="Reserve a catalog asset upload",
    description="Creates a pending catalog asset and returns a presigned upload URL. Available only to administrators.",
    response_description="Reserved catalog asset upload.",
    responses=CATALOG_ASSET_WRITE_RESPONSES,
)
@inject
async def reserve_catalog_asset_upload(
    request: Request,
    body: Annotated[ReserveCatalogAssetUploadRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogAssetUploadReservationResponse]:
    validate_reserve_catalog_asset_upload_request(request=body)
    reservation = await sender.send(ReserveAssetCommand(target=body.target, file=body.file))
    result = CatalogAssetUploadReservationResponse.model_validate(reservation, from_attributes=True)
    return SuccessResponse(status=HTTP_201_CREATED, result=result, path=request.url.path)


@CATALOG_ASSET_ROUTER.post(
    "/{asset_id}/complete",
    status_code=HTTP_200_OK,
    summary="Complete a catalog asset upload",
    description="Verifies the uploaded object and marks the catalog asset available. Available only to administrators.",
    response_description="Available catalog asset.",
    responses=CATALOG_ASSET_WRITE_RESPONSES,
)
@inject
async def complete_catalog_asset_upload(
    request: Request,
    asset_id: Annotated[UUID, Path(description="Catalog asset identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogAssetResponse]:
    asset = await sender.send(CompleteAssetCommand(asset_id=asset_id))
    result = CatalogAssetResponse.model_validate(asset, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@CATALOG_ASSET_ROUTER.delete(
    "/{asset_id}",
    status_code=HTTP_200_OK,
    summary="Delete a catalog asset",
    description="Deletes a catalog asset and its stored file. Available only to administrators.",
    response_description="Asset deleted.",
    responses=CATALOG_ASSET_WRITE_RESPONSES,
)
@inject
async def delete_catalog_asset(
    request: Request,
    asset_id: Annotated[UUID, Path(description="Catalog asset identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[None]:
    await sender.send(DeleteAssetCommand(asset_id=asset_id))
    return SuccessResponse(status=HTTP_200_OK, result=None, path=request.url.path)
