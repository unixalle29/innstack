from datetime import date
from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Body, Depends, Path, Query, Request
from starlette.status import HTTP_200_OK, HTTP_201_CREATED

from innstack import PageRequest, SortDirection, UseCaseBus
from innstack.modules.bookings.application.commands.cancel_booking import CancelBookingCommand
from innstack.modules.bookings.application.commands.complete_booking import CompleteBookingCommand
from innstack.modules.bookings.application.commands.create_booking import CreateBookingCommand
from innstack.modules.bookings.application.models.booking_summary import AllBookingFilters, BookingFilters
from innstack.modules.bookings.application.queries.get_all_bookings import GetAllBookingsQuery
from innstack.modules.bookings.application.queries.get_booking import GetBookingQuery
from innstack.modules.bookings.application.queries.get_bookings import GetBookingsQuery
from innstack.modules.bookings.application.queries.get_occupied_room_ids import GetOccupiedRoomIdsQuery
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.bookings.booking_openapi_responses import (
    BOOKING_ALL_RESPONSES,
    BOOKING_ITEM_RESPONSES,
    BOOKING_READ_RESPONSES,
    BOOKING_WRITE_RESPONSES,
)
from innstack.presentation.http.bookings.booking_request_validators import (
    validate_booking_filters,
    validate_create_booking_request,
    validate_occupied_room_ids_request,
)
from innstack.presentation.http.bookings.booking_requests import CreateBookingRequest
from innstack.presentation.http.bookings.booking_responses import (
    BookingListResponse,
    BookingResponse,
    OccupiedRoomIdsResponse,
)

TAGS = [{"name": "Bookings", "description": "Booking management."}]

BOOKING_ROUTER = APIRouter(prefix="/bookings", tags=["Bookings"], dependencies=[Depends(BEARER_AUTH_SCHEME)])


@BOOKING_ROUTER.get(
    "/occupied-room-ids",
    status_code=HTTP_200_OK,
    summary="List occupied rooms",
    description="Returns room identifiers occupied for the selected date range.",
    response_description="Occupied room identifiers.",
    responses=BOOKING_READ_RESPONSES,
)
@inject
async def list_occupied_room_ids(
    r: Request,
    sender: FromDishka[UseCaseBus],
    check_in: Annotated[date, Query(description="Check-in date.")],
    check_out: Annotated[date, Query(description="Check-out date.")],
) -> SuccessResponse[OccupiedRoomIdsResponse]:
    validate_occupied_room_ids_request(check_in=check_in, check_out=check_out)
    occupied = await sender.send(GetOccupiedRoomIdsQuery(check_in=check_in, check_out=check_out))
    result = OccupiedRoomIdsResponse.model_validate(occupied, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@BOOKING_ROUTER.get(
    "",
    status_code=HTTP_200_OK,
    summary="List bookings",
    description="Returns bookings of the authenticated account.",
    response_description="Bookings page.",
    responses=BOOKING_READ_RESPONSES,
)
@inject
async def list_bookings(  # noqa: PLR0917
    r: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    status: Annotated[BookingStatus | None, Query()] = None,
    check_in_from: Annotated[date | None, Query()] = None,
    check_in_to: Annotated[date | None, Query()] = None,
    sort: Annotated[SortDirection, Query()] = SortDirection.DESC,
) -> SuccessResponse[BookingListResponse]:
    validate_booking_filters(check_in_from=check_in_from, check_in_to=check_in_to)
    filters = BookingFilters(hotel_id, room_id, status, check_in_from, check_in_to, sort)
    bookings = await sender.send(GetBookingsQuery(filters=filters, pagination=pagination))
    items = [BookingResponse.model_validate(booking, from_attributes=True) for booking in bookings.items]
    result = BookingListResponse(items=items, total=bookings.total, limit=pagination.limit, offset=pagination.offset)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@BOOKING_ROUTER.get(
    "/all",
    status_code=HTTP_200_OK,
    summary="List all bookings",
    description="Returns all bookings. Available only to administrators.",
    response_description="Bookings page.",
    responses=BOOKING_ALL_RESPONSES,
)
@inject
async def list_all_bookings(  # noqa: PLR0917
    r: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
    account_id: Annotated[UUID | None, Query()] = None,
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    status: Annotated[BookingStatus | None, Query()] = None,
    check_in_from: Annotated[date | None, Query()] = None,
    check_in_to: Annotated[date | None, Query()] = None,
    sort: Annotated[SortDirection, Query()] = SortDirection.DESC,
) -> SuccessResponse[BookingListResponse]:
    validate_booking_filters(check_in_from=check_in_from, check_in_to=check_in_to)
    filters = AllBookingFilters(account_id, hotel_id, room_id, status, check_in_from, check_in_to, sort)
    bookings = await sender.send(GetAllBookingsQuery(filters=filters, pagination=pagination))
    items = [BookingResponse.model_validate(booking, from_attributes=True) for booking in bookings.items]
    result = BookingListResponse(items=items, total=bookings.total, limit=pagination.limit, offset=pagination.offset)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@BOOKING_ROUTER.get(
    "/{booking_id}",
    status_code=HTTP_200_OK,
    summary="Get a booking",
    description="Returns a booking of the authenticated account.",
    response_description="Booking details.",
    responses=BOOKING_ITEM_RESPONSES,
)
@inject
async def get_booking(
    r: Request,
    booking_id: Annotated[UUID, Path(description="Booking identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[BookingResponse]:
    booking = await sender.send(GetBookingQuery(booking_id=booking_id))
    result = BookingResponse.model_validate(booking, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@BOOKING_ROUTER.post(
    "",
    status_code=HTTP_201_CREATED,
    summary="Create a booking",
    description="Creates a booking for the authenticated account.",
    response_description="Created booking.",
    responses=BOOKING_WRITE_RESPONSES,
)
@inject
async def create_booking(
    r: Request,
    body: Annotated[CreateBookingRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[BookingResponse]:
    validate_create_booking_request(request=body)
    command = CreateBookingCommand(reservation=body.reservation, guests=body.guests)
    booking = await sender.send(command)
    result = BookingResponse.model_validate(booking, from_attributes=True)
    return SuccessResponse(status=HTTP_201_CREATED, result=result, path=r.url.path)


@BOOKING_ROUTER.post(
    "/{booking_id}/cancellation",
    status_code=HTTP_200_OK,
    summary="Cancel a booking",
    description="Cancels a booking of the authenticated account.",
    response_description="Cancelled booking.",
    responses=BOOKING_ITEM_RESPONSES,
)
@inject
async def cancel_booking(
    r: Request,
    booking_id: Annotated[UUID, Path(description="Booking identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[BookingResponse]:
    booking = await sender.send(CancelBookingCommand(booking_id=booking_id))
    result = BookingResponse.model_validate(booking, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@BOOKING_ROUTER.post(
    "/{booking_id}/completion",
    status_code=HTTP_200_OK,
    summary="Complete a booking",
    description="Marks a booking as completed after the check-out date. Available to the owner or an administrator.",
    response_description="Completed booking.",
    responses=BOOKING_ITEM_RESPONSES,
)
@inject
async def complete_booking(
    r: Request,
    booking_id: Annotated[UUID, Path(description="Booking identifier.")],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[BookingResponse]:
    booking = await sender.send(CompleteBookingCommand(booking_id=booking_id))
    result = BookingResponse.model_validate(booking, from_attributes=True)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)
