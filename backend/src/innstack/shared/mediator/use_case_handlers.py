from abc import ABC, abstractmethod
from typing import Generic, TypeVar

from innstack.shared.mediator.message_contracts import DomainEvent, UseCase

TRes_co = TypeVar("TRes_co", covariant=True)
TReq_contra = TypeVar("TReq_contra", bound=UseCase, contravariant=True)
TNot_contra = TypeVar("TNot_contra", bound=DomainEvent, contravariant=True)


class UseCaseHandler(ABC, Generic[TReq_contra, TRes_co]):
    @abstractmethod
    async def execute(self, request: TReq_contra) -> TRes_co: ...


class DomainEventHandler(ABC, Generic[TNot_contra]):
    @abstractmethod
    async def execute(self, notification: TNot_contra) -> None: ...
