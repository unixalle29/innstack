from dataclasses import dataclass

from innstack import PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.city_suggestion_summary import (
    CitySuggestionFilters,
    CitySuggestions,
)
from innstack.modules.catalog.application.protocols.city_suggestion_gateway import (
    CitySuggestionGateway,
)


@dataclass(slots=True, frozen=True)
class GetCitySuggestionsQuery(UseCase[CitySuggestions]):
    filters: CitySuggestionFilters


class GetCitySuggestionsHandler(UseCaseHandler[GetCitySuggestionsQuery, CitySuggestions]):
    def __init__(
        self,
        identity_provider: PrincipalProvider,
        city_suggestion_gateway: CitySuggestionGateway,
    ) -> None:
        self._identity_provider = identity_provider
        self._city_suggestion_gateway = city_suggestion_gateway

    async def execute(self, request: GetCitySuggestionsQuery) -> CitySuggestions:
        self._identity_provider.get_principal()
        return await self._city_suggestion_gateway.suggest(filters=request.filters)
