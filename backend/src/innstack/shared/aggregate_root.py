from abc import ABC
from collections.abc import Hashable
from dataclasses import dataclass, field
from typing import Generic, TypeVar

from innstack.shared.mediator.message_contracts import DomainEvent

TEntityID = TypeVar("TEntityID", bound=Hashable)


@dataclass(kw_only=True)
class AggregateRoot(ABC, Generic[TEntityID]):
    id: TEntityID
    domain_events: list[DomainEvent] = field(default_factory=list)

    def record_domain_event(self, event: DomainEvent) -> None:
        self.domain_events.append(event)

    def pull_domain_events(self) -> list[DomainEvent]:
        events = self.domain_events.copy()
        self.domain_events.clear()
        return events

    def __hash__(self) -> int:
        return hash(self.id)

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, AggregateRoot):
            return NotImplemented
        return bool(self.id == other.id)
