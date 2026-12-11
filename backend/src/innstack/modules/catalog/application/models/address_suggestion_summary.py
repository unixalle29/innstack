from dataclasses import dataclass, field


@dataclass(slots=True, frozen=True)
class AddressSuggestionSummary:
    value: str
    city: str | None
    street: str | None
    house: str | None
    latitude: float | None
    longitude: float | None


@dataclass(slots=True, frozen=True)
class AddressSuggestionFilters:
    query: str
    limit: int = field(default=10)


@dataclass(slots=True, frozen=True)
class AddressSuggestions:
    items: tuple[AddressSuggestionSummary, ...]
