from typing import Generic, TypeVar

TRes = TypeVar("TRes")


class UseCase(Generic[TRes]): ...


class DomainEvent: ...
