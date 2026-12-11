from typing import Protocol, TypeVar

from innstack.shared.mediator.message_contracts import UseCase

TRes = TypeVar("TRes")


class UseCaseBus(Protocol):
    async def send(self, request: UseCase[TRes]) -> TRes: ...
