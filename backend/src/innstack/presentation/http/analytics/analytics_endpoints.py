from datetime import date
from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Depends, Query, Request
from starlette.status import HTTP_200_OK

from innstack import UseCaseBus
from innstack.modules.bookings.application.models.analytics_metrics import (
    AnalyticsAdrFilters,
    AnalyticsBookingsFilters,
    AnalyticsCompletedBookingsFilters,
    AnalyticsHotelBookingsFilters,
    AnalyticsHotelRevenueFilters,
    AnalyticsLeadTimeFilters,
    AnalyticsNightsFilters,
    AnalyticsRevenueFilters,
    AnalyticsRoomBookingsFilters,
    AnalyticsRoomRevenueFilters,
    AnalyticsStatusFilters,
)
from innstack.modules.bookings.application.queries.analytics.get_lead_time import (
    GetLeadTimeQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_adr import (
    GetMonthlyAdrQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_bookings import (
    GetMonthlyBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_completed_bookings import (
    GetMonthlyCompletedBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_nights import (
    GetMonthlyNightsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_revenue import (
    GetMonthlyRevenueQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_status_breakdown import (
    GetStatusBreakdownQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_hotels_bookings import (
    GetTopHotelsBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_hotels_revenue import (
    GetTopHotelsRevenueQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_rooms_bookings import (
    GetTopRoomsBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_rooms_revenue import (
    GetTopRoomsRevenueQuery,
)
from innstack.presentation.http.analytics.analytics_openapi_responses import ANALYTICS_READ_RESPONSES
from innstack.presentation.http.analytics.analytics_request_validators import validate_analytics_period
from innstack.presentation.http.analytics.analytics_responses import (
    AnalyticsHotelBookingsListResponse,
    AnalyticsHotelBookingsResponse,
    AnalyticsHotelRevenueListResponse,
    AnalyticsHotelRevenueResponse,
    AnalyticsLeadTimeListResponse,
    AnalyticsLeadTimeResponse,
    AnalyticsMonthlyAdrListResponse,
    AnalyticsMonthlyAdrResponse,
    AnalyticsMonthlyBookingsListResponse,
    AnalyticsMonthlyBookingsResponse,
    AnalyticsMonthlyCompletedBookingsListResponse,
    AnalyticsMonthlyCompletedBookingsResponse,
    AnalyticsMonthlyNightsListResponse,
    AnalyticsMonthlyNightsResponse,
    AnalyticsMonthlyRevenueListResponse,
    AnalyticsMonthlyRevenueResponse,
    AnalyticsRoomBookingsListResponse,
    AnalyticsRoomBookingsResponse,
    AnalyticsRoomRevenueListResponse,
    AnalyticsRoomRevenueResponse,
    AnalyticsStatusListResponse,
    AnalyticsStatusResponse,
)
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME

TAGS = [{"name": "Analytics", "description": "Administrator analytics metrics."}]

ANALYTICS_ROUTER = APIRouter(prefix="/analytics", tags=["Analytics"], dependencies=[Depends(BEARER_AUTH_SCHEME)])


@ANALYTICS_ROUTER.get(
    "/monthly/revenue",
    status_code=HTTP_200_OK,
    summary="Monthly revenue",
    description="Returns monthly revenue. Available only to administrators.",
    response_description="Monthly revenue metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_monthly_revenue(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsMonthlyRevenueListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsRevenueFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, room_id=room_id, account_id=account_id
    )
    metrics = await sender.send(GetMonthlyRevenueQuery(filters=filters))
    items = [AnalyticsMonthlyRevenueResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsMonthlyRevenueListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/monthly/bookings",
    status_code=HTTP_200_OK,
    summary="Monthly bookings",
    description="Returns monthly bookings. Available only to administrators.",
    response_description="Monthly bookings metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_monthly_bookings(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsMonthlyBookingsListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsBookingsFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, room_id=room_id, account_id=account_id
    )
    metrics = await sender.send(GetMonthlyBookingsQuery(filters=filters))
    items = [AnalyticsMonthlyBookingsResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsMonthlyBookingsListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/monthly/completed-bookings",
    status_code=HTTP_200_OK,
    summary="Monthly completed bookings",
    description="Returns monthly completed bookings. Available only to administrators.",
    response_description="Monthly completed bookings metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_monthly_completed_bookings(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsMonthlyCompletedBookingsListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsCompletedBookingsFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, room_id=room_id, account_id=account_id,
    )
    metrics = await sender.send(GetMonthlyCompletedBookingsQuery(filters=filters))
    items = [
        AnalyticsMonthlyCompletedBookingsResponse.model_validate(metric, from_attributes=True) for metric in metrics
    ]
    result = AnalyticsMonthlyCompletedBookingsListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/monthly/nights",
    status_code=HTTP_200_OK,
    summary="Monthly completed nights",
    description="Returns monthly completed nights. Available only to administrators.",
    response_description="Monthly completed nights metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_monthly_nights(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsMonthlyNightsListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsNightsFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, room_id=room_id, account_id=account_id
    )
    metrics = await sender.send(GetMonthlyNightsQuery(filters=filters))
    items = [AnalyticsMonthlyNightsResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsMonthlyNightsListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/monthly/adr",
    status_code=HTTP_200_OK,
    summary="Monthly ADR",
    description="Returns monthly adr. Available only to administrators.",
    response_description="Monthly ADR metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_monthly_adr(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsMonthlyAdrListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsAdrFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, room_id=room_id, account_id=account_id
    )
    metrics = await sender.send(GetMonthlyAdrQuery(filters=filters))
    items = [AnalyticsMonthlyAdrResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsMonthlyAdrListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/statuses",
    status_code=HTTP_200_OK,
    summary="Booking status breakdown",
    description="Returns booking status breakdown. Available only to administrators.",
    response_description="Booking status breakdown metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_status_breakdown(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsStatusListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsStatusFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, room_id=room_id, account_id=account_id
    )
    metrics = await sender.send(GetStatusBreakdownQuery(filters=filters))
    items = [AnalyticsStatusResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsStatusListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/top-hotels/revenue",
    status_code=HTTP_200_OK,
    summary="Top hotels by revenue",
    description="Returns top hotels by revenue. Available only to administrators.",
    response_description="Top hotels by revenue metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_top_hotels_revenue(
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsHotelRevenueListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsHotelRevenueFilters(date_from=date_from, date_to=date_to, account_id=account_id)
    metrics = await sender.send(GetTopHotelsRevenueQuery(filters=filters))
    items = [AnalyticsHotelRevenueResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsHotelRevenueListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/top-hotels/bookings",
    status_code=HTTP_200_OK,
    summary="Top hotels by bookings",
    description="Returns top hotels by bookings. Available only to administrators.",
    response_description="Top hotels by bookings metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_top_hotels_bookings(
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsHotelBookingsListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsHotelBookingsFilters(date_from=date_from, date_to=date_to, account_id=account_id)
    metrics = await sender.send(GetTopHotelsBookingsQuery(filters=filters))
    items = [AnalyticsHotelBookingsResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsHotelBookingsListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/top-rooms/revenue",
    status_code=HTTP_200_OK,
    summary="Top rooms by revenue",
    description="Returns top rooms by revenue. Available only to administrators.",
    response_description="Top rooms by revenue metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_top_rooms_revenue(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsRoomRevenueListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsRoomRevenueFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, account_id=account_id
    )
    metrics = await sender.send(GetTopRoomsRevenueQuery(filters=filters))
    items = [AnalyticsRoomRevenueResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsRoomRevenueListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/top-rooms/bookings",
    status_code=HTTP_200_OK,
    summary="Top rooms by bookings",
    description="Returns top rooms by bookings. Available only to administrators.",
    response_description="Top rooms by bookings metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_top_rooms_bookings(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsRoomBookingsListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsRoomBookingsFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, account_id=account_id
    )
    metrics = await sender.send(GetTopRoomsBookingsQuery(filters=filters))
    items = [AnalyticsRoomBookingsResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsRoomBookingsListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)


@ANALYTICS_ROUTER.get(
    "/lead-time",
    status_code=HTTP_200_OK,
    summary="Lead time distribution",
    description="Returns lead time distribution. Available only to administrators.",
    response_description="Lead time distribution metrics.",
    responses=ANALYTICS_READ_RESPONSES,
)
@inject
async def list_lead_time(  # noqa: PLR0917
    request: Request,
    sender: FromDishka[UseCaseBus],
    date_from: Annotated[date, Query(description="Period start date.")],
    date_to: Annotated[date, Query(description="Period end date.")],
    hotel_id: Annotated[UUID | None, Query()] = None,
    room_id: Annotated[UUID | None, Query()] = None,
    account_id: Annotated[UUID | None, Query()] = None,
) -> SuccessResponse[AnalyticsLeadTimeListResponse]:
    validate_analytics_period(date_from=date_from, date_to=date_to)
    filters = AnalyticsLeadTimeFilters(
        date_from=date_from, date_to=date_to, hotel_id=hotel_id, room_id=room_id, account_id=account_id
    )
    metrics = await sender.send(GetLeadTimeQuery(filters=filters))
    items = [AnalyticsLeadTimeResponse.model_validate(metric, from_attributes=True) for metric in metrics]
    result = AnalyticsLeadTimeListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)
