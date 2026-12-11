from typing import Any

from httpx import AsyncClient, HTTPError

from innstack import BusinessError, FailureKind
from innstack.entrypoint.settings import Settings
from innstack.modules.catalog.application.models.address_suggestion_summary import (
    AddressSuggestionFilters,
    AddressSuggestions,
    AddressSuggestionSummary,
)
from innstack.modules.catalog.application.models.city_suggestion_summary import (
    CitySuggestionCoordinates,
    CitySuggestionDetails,
    CitySuggestionFilters,
    CitySuggestions,
    CitySuggestionSummary,
)
from innstack.modules.catalog.application.protocols.city_suggestion_gateway import CitySuggestionGateway


class DadataCitySuggestionGateway(CitySuggestionGateway):
    def __init__(self, client: AsyncClient, config: Settings) -> None:
        self._client = client
        self._host = config.dadata.host.rstrip("/")
        self._api_key = config.dadata.api_key

    def _to_summary(self, raw: dict[str, Any]) -> CitySuggestionSummary | None:
        data = raw["data"]
        if data.get("city_type") != "г":  # noqa: RUF001
            return None

        return CitySuggestionSummary(
            details=CitySuggestionDetails(
                city=str(data["city"]),
                region=str(data.get("region") or ""),
                region_type=data.get("region_type"),
                region_type_full=data.get("region_type_full"),
            ),
            coordinates=CitySuggestionCoordinates(
                latitude=float(data["geo_lat"]) if data.get("geo_lat") is not None else None,
                longitude=float(data["geo_lon"]) if data.get("geo_lon") is not None else None,
            ),
        )

    def _to_address_summary(self, raw: dict[str, Any]) -> AddressSuggestionSummary | None:
        data = raw.get("data")
        if not isinstance(data, dict):
            return None

        return AddressSuggestionSummary(
            value=str(raw["value"]),
            city=str(data["city"]) if data.get("city") else None,
            street=str(data["street"]) if data.get("street") else None,
            house=str(data["house"]) if data.get("house") else None,
            latitude=float(data["geo_lat"]) if data.get("geo_lat") is not None else None,
            longitude=float(data["geo_lon"]) if data.get("geo_lon") is not None else None,
        )

    async def suggest_addresses(self, filters: AddressSuggestionFilters) -> AddressSuggestions:
        try:
            response = await self._client.post(
                f"{self._host}/suggestions/api/4_1/rs/suggest/address",
                headers={"Accept": "application/json", "Authorization": f"Token {self._api_key}"},
                json={
                    "query": filters.query,
                    "count": filters.limit,
                    "language": "ru",
                    "locations": [{"country": "Россия"}],
                },
            )
            response.raise_for_status()
            suggestions = response.json()["suggestions"]
            items = tuple(
                suggestion for raw in suggestions if (suggestion := self._to_address_summary(raw)) is not None
            )
        except (HTTPError, KeyError, TypeError, ValueError) as error:
            raise BusinessError(error_message="Dadata request failed", error_type=FailureKind.BUSINESS_ERROR) from error

        return AddressSuggestions(items=items)

    async def suggest(self, filters: CitySuggestionFilters) -> CitySuggestions:
        try:
            response = await self._client.post(
                f"{self._host}/suggestions/api/4_1/rs/suggest/address",
                headers={"Accept": "application/json", "Authorization": f"Token {self._api_key}"},
                json={
                    "query": filters.query,
                    "count": filters.limit,
                    "language": "ru",
                    "from_bound": {"value": "city"},
                    "to_bound": {"value": "city"},
                    "locations": [{"country": "Россия"}],
                },
            )
            response.raise_for_status()
            suggestions = response.json()["suggestions"]
            items = tuple(suggestion for raw in suggestions if (suggestion := self._to_summary(raw)) is not None)
        except (HTTPError, KeyError, TypeError, ValueError) as error:
            raise BusinessError(error_message="Dadata request failed", error_type=FailureKind.BUSINESS_ERROR) from error

        return CitySuggestions(items=items)
