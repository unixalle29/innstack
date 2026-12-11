from typing import Protocol

from innstack.shared.mediator.message_contracts import DomainEvent


class DomainEventPublisher(Protocol):
    async def publish(self, notification: DomainEvent) -> None: ...
