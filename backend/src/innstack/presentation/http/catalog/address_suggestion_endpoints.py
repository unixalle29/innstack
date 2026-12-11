from typing import Annotated

from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Depends, Query, Request
from starlette.status import HTTP_200_OK

from innstack import UseCaseBus
from innstack.modules.catalog.application.models.address_suggestion_summary import AddressSuggestionFilters
from innstack.modules.catalog.application.queries.get_address_suggestions import GetAddressSuggestionsQuery
from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.bearer_authentication import BEARER_AUTH_SCHEME
from innstack.presentation.http.catalog.catalog_openapi_responses import CATALOG_ADDRESS_SUGGESTION_LIST_RESPONSES
from innstack.presentation.http.catalog.catalog_responses import (
    CatalogAddressSuggestionListResponse,
    CatalogAddressSuggestionResponse,
)

TAGS = [{"name": "Catalog: Addresses", "description": "Address suggestions for hotel management."}]

ADDRESS_SUGGESTION_ROUTER = APIRouter(
    prefix="/addresses", tags=["Catalog: Addresses"], dependencies=[Depends(BEARER_AUTH_SCHEME)]
)


@ADDRESS_SUGGESTION_ROUTER.get(
    "/suggest",
    status_code=HTTP_200_OK,
    summary="Suggest addresses",
    description=(
        "Returns address suggestions with city, street, house and coordinates. Available only to administrators."
    ),
    response_description="Address suggestions.",
    responses=CATALOG_ADDRESS_SUGGESTION_LIST_RESPONSES,
)
@inject
async def suggest_addresses(
    r: Request,
    sender: FromDishka[UseCaseBus],
    query: Annotated[str, Query(min_length=1, max_length=100)],
    limit: Annotated[int, Query(ge=1, le=20)] = 10,
) -> SuccessResponse[CatalogAddressSuggestionListResponse]:
    suggestions = await sender.send(GetAddressSuggestionsQuery(AddressSuggestionFilters(query=query, limit=limit)))
    items = [
        CatalogAddressSuggestionResponse.model_validate(suggestion, from_attributes=True)
        for suggestion in suggestions.items
    ]
    result = CatalogAddressSuggestionListResponse(items=items)
    return SuccessResponse(status=HTTP_200_OK, result=result, path=r.url.path)
