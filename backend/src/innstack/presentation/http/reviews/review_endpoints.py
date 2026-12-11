from typing import Annotated
from uuid import UUID

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Body, Depends, Query, Request
from starlette.status import HTTP_200_OK, HTTP_201_CREATED

from innstack import PageRequest, SortDirection, UseCaseBus
from innstack.modules.reviews.application.commands.create_review import CreateReviewCommand
from innstack.modules.reviews.application.models.review_summary import ReviewFilters
from innstack.modules.reviews.application.queries.get_reviews import GetReviewsQuery
from innstack.modules.reviews.domain.review.review_value_objects import (
    ReviewContent,
    ReviewSubject,
    ReviewTargetType,
)
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.reviews.review_openapi_responses import (
    REVIEW_READ_RESPONSES,
    REVIEW_WRITE_RESPONSES,
)
from innstack.presentation.http.reviews.review_requests import CreateReviewRequest
from innstack.presentation.http.reviews.review_responses import ReviewListResponse, ReviewResponse

TAGS = [{"name": "Reviews", "description": "Hotel and room reviews."}]

REVIEW_ROUTER = APIRouter(prefix="/reviews", tags=["Reviews"], dependencies=[Depends(BEARER_AUTH_SCHEME)])


@REVIEW_ROUTER.get(
    "",
    status_code=HTTP_200_OK,
    summary="List reviews",
    description="Returns reviews for a hotel or room.",
    response_description="Reviews page.",
    responses=REVIEW_READ_RESPONSES,
)
@inject
async def list_reviews(  # noqa: PLR0917
    r: Request,
    pagination: Annotated[PageRequest, Depends(PageRequest)],
    sender: FromDishka[UseCaseBus],
    target_type: Annotated[ReviewTargetType | None, Query()] = None,
    target_id: Annotated[UUID | None, Query()] = None,
    sort: Annotated[SortDirection, Query()] = SortDirection.DESC,
) -> SuccessResponse[ReviewListResponse]:
    reviews = await sender.send(
        GetReviewsQuery(
            filters=ReviewFilters(target_type=target_type, target_id=target_id, sort=sort),
            pagination=pagination,
        )
    )
    items = [ReviewResponse.model_validate(review, from_attributes=True) for review in reviews.items]
    result = ReviewListResponse(
        items=items,
        total=reviews.total,
        average_rating=reviews.average_rating,
        limit=pagination.limit,
        offset=pagination.offset,
    )
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)


@REVIEW_ROUTER.post(
    "",
    status_code=HTTP_201_CREATED,
    summary="Create a review",
    description="Creates a review for a completed stay at a hotel or room.",
    response_description="Created review.",
    responses=REVIEW_WRITE_RESPONSES,
)
@inject
async def create_review(
    r: Request,
    body: Annotated[CreateReviewRequest, Body()],
    sender: FromDishka[UseCaseBus],
) -> SuccessResponse[ReviewResponse]:
    review = await sender.send(
        CreateReviewCommand(
            subject=ReviewSubject(target_type=body.target_type, target_id=body.target_id),
            content=ReviewContent(rating=body.rating, text=body.text),
        )
    )
    result = ReviewResponse.model_validate(review, from_attributes=True)
    return SuccessResponse(status=HTTP_201_CREATED, result=result, path=r.url.path)
