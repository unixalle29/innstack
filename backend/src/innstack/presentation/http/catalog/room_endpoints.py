from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Body, Depends, Path, Query, Request
from starlette.status import HTTP_200_OK, HTTP_201_CREATED

from innstack import Money, PageRequest, SortDirection, UseCaseBus
from innstack.modules.catalog.application.commands.create_room import CreateRoomCommand
from innstack.modules.catalog.application.commands.update_room import UpdateRoomCommand
from innstack.modules.catalog.application.models.room_summary import RoomFilters
from innstack.modules.catalog.application.queries.get_room import GetRoomQuery
from innstack.modules.catalog.application.queries.get_room_map import GetRoomMapQuery
from innstack.modules.catalog.application.queries.get_rooms import GetRoomsQuery
from innstack.modules.catalog.domain.hotel.hotel_value_objects import PropertyType
from innstack.modules.catalog.domain.room.room_value_objects import RoomCategory
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.catalog.catalog_openapi_responses import (
    CATALOG_ROOM_ITEM_RESPONSES,
    CATALOG_ROOM_READ_RESPONSES,
    CATALOG_ROOM_WRITE_RESPONSES,
)
from innstack.presentation.http.catalog.catalog_request_validators import (
    validate_create_room_request,
    validate_room_filters,
    validate_update_room_request,
)
from innstack.presentation.http.catalog.catalog_requests import CreateRoomRequest, UpdateRoomRequest
from innstack.presentation.http.catalog.catalog_responses import (
    CatalogRoomListResponse,
    CatalogRoomMapMarkerResponse,
    CatalogRoomMapResponse,
    CatalogRoomResponse,
)

TAGS = [{"name": "Catalog: Rooms", "description": "Room catalog."}]

ROOM_ROUTER = APIRouter(prefix="/rooms", tags=["Catalog: Rooms"], dependencies=[Depends(BEARER_AUTH_SCHEME)])


@ROOM_ROUTER.get(
    "",
    status_code=HTTP_200_OK,
    summary="List rooms",
    description="Returns a filtered and paginated room page.",
    response_description="Rooms page.",
    responses=CATALOG_ROOM_READ_RESPONSES,
)
@inject
async def list_rooms(  # noqa: PLR0917
    r: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
    hotel_id: Annotated[UUID | None, Query()] = None,
    city: Annotated[str | None, Query()] = None,
    guests: Annotated[int | None, Query(ge=1)] = None,
    max_price: Annotated[int | None, Query(ge=0)] = None,
    category: Annotated[tuple[RoomCategory, ...], Query()] = (),
    stars: Annotated[tuple[int, ...], Query()] = (),
    property_type: Annotated[tuple[PropertyType, ...], Query()] = (),
    min_area: Annotated[float | None, Query(ge=0)] = None,
    max_area: Annotated[float | None, Query(ge=0)] = None,
    excluded_room_ids: Annotated[tuple[UUID, ...], Query()] = (),
    sort: Annotated[SortDirection, Query()] = SortDirection.ASC,
) -> SuccessResponse[CatalogRoomListResponse]:
    validate_room_filters(stars=stars, min_area=min_area, max_area=max_area)
    max_price_money = Money(amount=max_price) if max_price is not None else None
    filters = RoomFilters(
        hotel_id=hotel_id,
        city=city,
        guests=guests,
        max_price=max_price_money,
        categories=list(category),
        stars=list(stars),
        property_types=list(property_type),
        min_area=min_area,
        max_area=max_area,
        excluded_room_ids=list(excluded_room_ids),
        sort=sort,
    )
    rooms = await sender.send(GetRoomsQuery(filters=filters, pagination=pagination))
    items = [CatalogRoomResponse.model_validate(room, from_attributes=True) for room in rooms.items]
    result = CatalogRoomListResponse(items=items, total=rooms.total, limit=pagination.limit, offset=pagination.offset)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@ROOM_ROUTER.get(
    "/map",
    status_code=HTTP_200_OK,
    summary="Get room map markers",
    description="Returns room markers with exact room prices.",
    response_description="Room map markers.",
    responses=CATALOG_ROOM_READ_RESPONSES,
)
@inject
async def get_room_map(  # noqa: PLR0917
    r: Request,
    sender: FromDishka[UseCaseBus],
    hotel_id: Annotated[UUID | None, Query()] = None,
    city: Annotated[str | None, Query()] = None,
    guests: Annotated[int | None, Query(ge=1)] = None,
    max_price: Annotated[int | None, Query(ge=0)] = None,
    category: Annotated[tuple[RoomCategory, ...], Query()] = (),
    stars: Annotated[tuple[int, ...], Query()] = (),
    property_type: Annotated[tuple[PropertyType, ...], Query()] = (),
    min_area: Annotated[float | None, Query(ge=0)] = None,
    max_area: Annotated[float | None, Query(ge=0)] = None,
    excluded_room_ids: Annotated[tuple[UUID, ...], Query()] = (),
) -> SuccessResponse[CatalogRoomMapResponse]:
    validate_room_filters(stars=stars, min_area=min_area, max_area=max_area)
    max_price_money = Money(amount=max_price) if max_price is not None else None
    filters = RoomFilters(
        hotel_id=hotel_id,
        city=city,
        guests=guests,
        max_price=max_price_money,
        categories=list(category),
        stars=list(stars),
        property_types=list(property_type),
        min_area=min_area,
        max_area=max_area,
        excluded_room_ids=list(excluded_room_ids),
    )
    markers = await sender.send(GetRoomMapQuery(filters=filters))
    items = [CatalogRoomMapMarkerResponse.model_validate(marker, from_attributes=True) for marker in markers.items]
    result = CatalogRoomMapResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@ROOM_ROUTER.get(
    "/{room_id}",
    status_code=HTTP_200_OK,
    summary="Get a room",
    description="Returns a room by identifier.",
    response_description="Room details.",
    responses=CATALOG_ROOM_ITEM_RESPONSES,
)
@inject
async def get_room(
    r: Request,
    room_id: Annotated[UUID, Path(description="Room identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogRoomResponse]:
    room = await sender.send(GetRoomQuery(room_id=room_id))
    result = CatalogRoomResponse.model_validate(room, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@ROOM_ROUTER.put(
    "/{room_id}",
    status_code=HTTP_200_OK,
    summary="Update a room",
    description="Updates room details, specification and price. Available only to administrators.",
    response_description="Updated room.",
    responses=CATALOG_ROOM_WRITE_RESPONSES,
)
@inject
async def update_room(
    request: Request,
    room_id: Annotated[UUID, Path(description="Room identifier.")],
    body: Annotated[UpdateRoomRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogRoomResponse]:
    validate_update_room_request(request=body)
    room = await sender.send(
        UpdateRoomCommand(room_id=room_id, details=body.details, specification=body.specification, price=body.price)
    )
    result = CatalogRoomResponse.model_validate(room, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ROOM_ROUTER.post(
    "",
    status_code=HTTP_201_CREATED,
    summary="Create a room",
    description="Creates a room for the specified hotel. Available only to administrators.",
    response_description="Created room.",
    responses=CATALOG_ROOM_WRITE_RESPONSES,
)
@inject
async def create_room(
    request: Request,
    body: Annotated[CreateRoomRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[CatalogRoomResponse]:
    validate_create_room_request(request=body)
    room = await sender.send(
        CreateRoomCommand(
            hotel_id=body.hotel_id, details=body.details, specification=body.specification, price=body.price
        )
    )
    result = CatalogRoomResponse.model_validate(room, from_attributes=True)
    return SuccessResponse(status=HTTP_201_CREATED, result=result, path=request.url.path)
