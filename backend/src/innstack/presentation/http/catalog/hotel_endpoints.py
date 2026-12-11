from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Body, Depends, Path, Request
from starlette.status import HTTP_200_OK, HTTP_201_CREATED

from innstack import PageRequest, UseCaseBus
from innstack.modules.catalog.application.commands.create_hotel import CreateHotelCommand
from innstack.modules.catalog.application.commands.update_hotel import UpdateHotelCommand
from innstack.modules.catalog.application.queries.get_hotel import GetHotelQuery
from innstack.modules.catalog.application.queries.get_hotel_map import GetHotelMapQuery
from innstack.modules.catalog.application.queries.get_hotels import GetHotelsQuery
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.catalog.catalog_openapi_responses import (
    CATALOG_HOTEL_ITEM_RESPONSES,
    CATALOG_HOTEL_LIST_RESPONSES,
    CATALOG_HOTEL_WRITE_RESPONSES,
)
from innstack.presentation.http.catalog.catalog_request_validators import (
    validate_create_hotel_request,
    validate_update_hotel_request,
)
from innstack.presentation.http.catalog.catalog_requests import CreateHotelRequest, UpdateHotelRequest
from innstack.presentation.http.catalog.catalog_responses import (
    CatalogHotelListResponse,
    CatalogHotelMapMarkerResponse,
    CatalogHotelMapResponse,
    CatalogHotelResponse,
)

TAGS = [{"name": "Catalog: Hotels", "description": "Hotel details."}]

HOTEL_ROUTER = APIRouter(prefix="/hotels", tags=["Catalog: Hotels"], dependencies=[Depends(BEARER_AUTH_SCHEME)])


@HOTEL_ROUTER.get(
    "",
    status_code=HTTP_200_OK,
    summary="List hotels",
    description="Returns a paginated list of all hotels. Available only to administrators.",
    response_description="Hotels page.",
    responses=CATALOG_HOTEL_LIST_RESPONSES,
)
@inject
async def list_hotels(
    request: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogHotelListResponse]:
    hotels = await sender.send(GetHotelsQuery(pagination=pagination))
    items = [CatalogHotelResponse.model_validate(hotel, from_attributes=True) for hotel in hotels.items]
    result = CatalogHotelListResponse(items=items, total=hotels.total, limit=pagination.limit, offset=pagination.offset)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@HOTEL_ROUTER.get(
    "/map",
    status_code=HTTP_200_OK,
    summary="Get hotel map markers",
    description="Returns map markers for all hotels. Available only to administrators.",
    response_description="Hotel map markers.",
    responses=CATALOG_HOTEL_LIST_RESPONSES,
)
@inject
async def get_hotel_map(
    request: Request,
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogHotelMapResponse]:
    markers = await sender.send(GetHotelMapQuery())
    items = [CatalogHotelMapMarkerResponse.model_validate(marker, from_attributes=True) for marker in markers.items]
    result = CatalogHotelMapResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@HOTEL_ROUTER.get(
    "/{hotel_id}",
    status_code=HTTP_200_OK,
    summary="Get a hotel",
    description="Returns a hotel by identifier.",
    response_description="Hotel details.",
    responses=CATALOG_HOTEL_ITEM_RESPONSES,
)
@inject
async def get_hotel(
    r: Request,
    hotel_id: Annotated[UUID, Path(description="Hotel identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogHotelResponse]:
    hotel = await sender.send(GetHotelQuery(hotel_id=hotel_id))
    result = CatalogHotelResponse.model_validate(hotel, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@HOTEL_ROUTER.put(
    "/{hotel_id}",
    status_code=HTTP_200_OK,
    summary="Update a hotel",
    description="Updates hotel details, address and classification. Available only to administrators.",
    response_description="Updated hotel.",
    responses=CATALOG_HOTEL_WRITE_RESPONSES,
)
@inject
async def update_hotel(
    request: Request,
    hotel_id: Annotated[UUID, Path(description="Hotel identifier.")],
    body: Annotated[UpdateHotelRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogHotelResponse]:
    validate_update_hotel_request(request=body)
    hotel = await sender.send(
        UpdateHotelCommand(
            hotel_id=hotel_id, details=body.details, address=body.address, classification=body.classification
        )
    )
    result = CatalogHotelResponse.model_validate(hotel, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@HOTEL_ROUTER.post(
    "",
    status_code=HTTP_201_CREATED,
    summary="Create a hotel",
    description="Creates a hotel. Available only to administrators.",
    response_description="Created hotel.",
    responses=CATALOG_HOTEL_WRITE_RESPONSES,
)
@inject
async def create_hotel(
    request: Request,
    body: Annotated[CreateHotelRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogHotelResponse]:
    validate_create_hotel_request(request=body)
    hotel = await sender.send(
        CreateHotelCommand(details=body.details, address=body.address, classification=body.classification)
    )
    result = CatalogHotelResponse.model_validate(hotel, from_attributes=True)
    return SuccessResponse(status=HTTP_201_CREATED, result=result, path=request.url.path)
