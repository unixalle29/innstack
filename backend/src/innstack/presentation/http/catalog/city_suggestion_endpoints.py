from typing import Annotated

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Depends, Query, Request
from starlette.status import HTTP_200_OK

from innstack import UseCaseBus
from innstack.modules.catalog.application.models.city_suggestion_summary import CitySuggestionFilters
from innstack.modules.catalog.application.queries.get_city_suggestions import GetCitySuggestionsQuery
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.catalog.catalog_openapi_responses import CATALOG_CITY_SUGGESTION_LIST_RESPONSES
from innstack.presentation.http.catalog.catalog_responses import (
    CatalogCitySuggestionListResponse,
    CatalogCitySuggestionResponse,
)

TAGS = [{"name": "Catalog: Cities", "description": "City suggestions for hotel search."}]

CITY_SUGGESTION_ROUTER = APIRouter(
    prefix="/cities", tags=["Catalog: Cities"], dependencies=[Depends(BEARER_AUTH_SCHEME)]
)


@CITY_SUGGESTION_ROUTER.get(
    "/suggest",
    status_code=HTTP_200_OK,
    summary="Suggest cities",
    description="Returns city suggestions for the hotel search input.",
    response_description="City suggestions.",
    responses=CATALOG_CITY_SUGGESTION_LIST_RESPONSES,
)
@inject
async def suggest_cities(
    r: Request,
    sender: FromDishka[UseCaseBus],
    query: Annotated[str, Query(min_length=1, max_length=100)],
    limit: Annotated[int, Query(ge=1, le=20)] = 10,
) -> SuccessResponse[CatalogCitySuggestionListResponse]:
    suggestions = await sender.send(GetCitySuggestionsQuery(CitySuggestionFilters(query=query, limit=limit)))
    items = [
        CatalogCitySuggestionResponse.model_validate(suggestion, from_attributes=True)
        for suggestion in suggestions.items
    ]
    result = CatalogCitySuggestionListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)
