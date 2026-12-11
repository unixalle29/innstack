from abc import ABC, abstractmethod

from innstack.modules.catalog.application.models.address_suggestion_summary import (
    AddressSuggestionFilters,
    AddressSuggestions,
)
from innstack.modules.catalog.application.models.city_suggestion_summary import (
    CitySuggestionFilters,
    CitySuggestions,
)


class CitySuggestionGateway(ABC):
    @abstractmethod
    async def suggest(self, filters: CitySuggestionFilters) -> CitySuggestions: ...
    @abstractmethod
    async def suggest_addresses(self, filters: AddressSuggestionFilters) -> AddressSuggestions: ...
