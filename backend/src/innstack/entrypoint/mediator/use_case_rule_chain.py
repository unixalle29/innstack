from collections.abc import Iterable
from typing import Any, cast

from innstack import ProceedUseCase, UseCase, UseCaseHandler, UseCaseRule


def build_use_case_rule_chain(
    handler: UseCaseHandler[Any, Any], rules: Iterable[UseCaseRule[Any, Any]]
) -> ProceedUseCase[Any, Any]:
    proceed = cast("ProceedUseCase[Any, Any]", handler.execute)

    for rule in rules:
        proceed = _wrap_with_rule(rule=rule, proceed=proceed)

    return proceed


def _wrap_with_rule(rule: UseCaseRule[Any, Any], proceed: ProceedUseCase[Any, Any]) -> ProceedUseCase[Any, Any]:
    async def wrapped(use_case: UseCase[Any]) -> Any:
        return await rule.apply(use_case, proceed)

    return wrapped
