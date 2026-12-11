from abc import ABC, abstractmethod
from collections.abc import Awaitable, Callable
from typing import Generic, TypeAlias, TypeVar

from innstack.shared.mediator.message_contracts import DomainEvent

TEvent = TypeVar("TEvent", bound=DomainEvent)

ProceedDomainEvent: TypeAlias = Callable[[TEvent], Awaitable[None]]


class DomainEventRule(ABC, Generic[TEvent]):
    @abstractmethod
    async def apply(self, event: TEvent, proceed: ProceedDomainEvent[TEvent]) -> None: ...
