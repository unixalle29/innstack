from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Depends, Path, Query, Request
from starlette.status import HTTP_200_OK, HTTP_201_CREATED

from innstack import PageRequest, SortDirection, UseCaseBus
from innstack.modules.favorites.application.commands.add_favorite import AddFavoriteCommand
from innstack.modules.favorites.application.commands.remove_favorite import RemoveFavoriteCommand
from innstack.modules.favorites.application.models.favorite_summary import FavoriteFilters
from innstack.modules.favorites.application.queries.get_favorite import GetFavoriteQuery
from innstack.modules.favorites.application.queries.get_favorite_by_room import GetFavoriteByRoomQuery
from innstack.modules.favorites.application.queries.get_favorites import GetFavoritesQuery
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.favorites.favorite_openapi_responses import (
    FAVORITE_ITEM_RESPONSES,
    FAVORITE_READ_RESPONSES,
    FAVORITE_WRITE_RESPONSES,
)
from innstack.presentation.http.favorites.favorite_responses import FavoriteListResponse, FavoriteResponse

TAGS = [{"name": "Favorites", "description": "Saved rooms."}]

FAVORITE_ROUTER = APIRouter(prefix="/favorites", tags=["Favorites"], dependencies=[Depends(BEARER_AUTH_SCHEME)])


@FAVORITE_ROUTER.get(
    "",
    status_code=HTTP_200_OK,
    summary="List favorites",
    description="Returns saved rooms of the authenticated account.",
    response_description="Paginated favorites.",
    responses=FAVORITE_READ_RESPONSES,
)
@inject
async def list_favorites(
    r: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
    sort: Annotated[SortDirection, Query()] = SortDirection.DESC,
) -> SuccessResponse[FavoriteListResponse]:
    favorites = await sender.send(GetFavoritesQuery(filters=FavoriteFilters(sort=sort), pagination=pagination))
    items = [FavoriteResponse.model_validate(favorite, from_attributes=True) for favorite in favorites.items]
    result = FavoriteListResponse(items=items, total=favorites.total, limit=pagination.limit, offset=pagination.offset)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@FAVORITE_ROUTER.get(
    "/rooms/{room_id}",
    status_code=HTTP_200_OK,
    summary="Check a favorite room",
    description="Returns the saved favorite for the specified room.",
    response_description="Favorite details.",
    responses=FAVORITE_ITEM_RESPONSES,
)
@inject
async def get_favorite_by_room(
    r: Request,
    room_id: Annotated[UUID, Path(description="Room identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[FavoriteResponse]:
    favorite = await sender.send(GetFavoriteByRoomQuery(room_id=room_id))
    result = FavoriteResponse.model_validate(favorite, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@FAVORITE_ROUTER.get(
    "/{favorite_id}",
    status_code=HTTP_200_OK,
    summary="Get a favorite",
    description="Returns a favorite of the authenticated account.",
    response_description="Favorite details.",
    responses=FAVORITE_ITEM_RESPONSES,
)
@inject
async def get_favorite(
    r: Request,
    favorite_id: Annotated[UUID, Path(description="Favorite identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[FavoriteResponse]:
    favorite = await sender.send(GetFavoriteQuery(favorite_id=favorite_id))
    result = FavoriteResponse.model_validate(favorite, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@FAVORITE_ROUTER.post(
    "/rooms/{room_id}",
    status_code=HTTP_201_CREATED,
    summary="Add a favorite room",
    description="Adds a room to favorites.",
    response_description="Saved favorite.",
    responses=FAVORITE_WRITE_RESPONSES,
)
@inject
async def add_favorite(
    r: Request,
    room_id: Annotated[UUID, Path(description="Room identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[FavoriteResponse]:
    favorite = await sender.send(AddFavoriteCommand(room_id=room_id))
    result = FavoriteResponse.model_validate(favorite, from_attributes=True)
    return SuccessResponse(status=HTTP_201_CREATED, result=result, path=r.url.path)


@FAVORITE_ROUTER.delete(
    "/rooms/{room_id}",
    status_code=HTTP_200_OK,
    summary="Remove a favorite room",
    description="Removes a room from favorites.",
    response_description="Favorite removed.",
    responses=FAVORITE_ITEM_RESPONSES,
)
@inject
async def remove_favorite(
    r: Request,
    room_id: Annotated[UUID, Path(description="Room identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[None]:
    await sender.send(RemoveFavoriteCommand(room_id=room_id))
    return SuccessResponse(status=HTTP_200_OK, result=None, path=r.url.path)
