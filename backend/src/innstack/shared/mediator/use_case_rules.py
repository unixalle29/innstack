from abc import ABC, abstractmethod
from collections.abc import Awaitable, Callable
from typing import Any, Generic, TypeAlias, TypeVar

from innstack.shared.mediator.message_contracts import UseCase

TUseCase = TypeVar("TUseCase", bound=UseCase[Any])
TResult = TypeVar("TResult")

ProceedUseCase: TypeAlias = Callable[[TUseCase], Awaitable[TResult]]


class UseCaseRule(ABC, Generic[TUseCase, TResult]):
    @abstractmethod
    async def apply(self, use_case: TUseCase, proceed: ProceedUseCase[TUseCase, TResult]) -> TResult: ...
