from dataclasses import dataclass

from innstack import AccountRole, BusinessError, FailureKind, PrincipalProvider, UseCase, UseCaseHandler
from innstack.modules.catalog.application.models.address_suggestion_summary import (
    AddressSuggestionFilters,
    AddressSuggestions,
)
from innstack.modules.catalog.application.protocols.city_suggestion_gateway import (
    CitySuggestionGateway,
)


@dataclass(slots=True, frozen=True)
class GetAddressSuggestionsQuery(UseCase[AddressSuggestions]):
    filters: AddressSuggestionFilters


class GetAddressSuggestionsHandler(UseCaseHandler[GetAddressSuggestionsQuery, AddressSuggestions]):
    def __init__(
        self,
        identity_provider: PrincipalProvider,
        city_suggestion_gateway: CitySuggestionGateway,
    ) -> None:
        self._identity_provider = identity_provider
        self._city_suggestion_gateway = city_suggestion_gateway

    async def execute(self, request: GetAddressSuggestionsQuery) -> AddressSuggestions:
        principal = self._identity_provider.get_principal()
        if principal.role is not AccountRole.ADMIN:
            message = "Admin access required"
            raise BusinessError(error_message=message, error_type=FailureKind.FORBIDDEN)

        return await self._city_suggestion_gateway.suggest_addresses(filters=request.filters)
