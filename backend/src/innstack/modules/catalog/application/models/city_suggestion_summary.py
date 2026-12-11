from dataclasses import dataclass, field


@dataclass(slots=True, frozen=True)
class CitySuggestionDetails:
    city: str
    region: str
    region_type: str | None
    region_type_full: str | None


@dataclass(slots=True, frozen=True)
class CitySuggestionCoordinates:
    latitude: float | None
    longitude: float | None


@dataclass(slots=True, frozen=True)
class CitySuggestionSummary:
    details: CitySuggestionDetails
    coordinates: CitySuggestionCoordinates


@dataclass(slots=True, frozen=True)
class CitySuggestionFilters:
    query: str
    limit: int = field(default=10)


@dataclass(slots=True, frozen=True)
class CitySuggestions:
    items: tuple[CitySuggestionSummary, ...]
