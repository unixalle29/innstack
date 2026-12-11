from collections.abc import Iterable
from typing import Any, cast

from innstack import DomainEvent, DomainEventRule, ProceedDomainEvent


def build_domain_event_rule_chain(handler: Any, rules: Iterable[DomainEventRule[Any]]) -> ProceedDomainEvent[Any]:
    proceed = cast("ProceedDomainEvent[Any]", handler.execute)

    for rule in rules:
        proceed = _wrap_with_rule(rule=rule, proceed=proceed)

    return proceed


def _wrap_with_rule(rule: DomainEventRule[Any], proceed: ProceedDomainEvent[Any]) -> ProceedDomainEvent[Any]:
    async def wrapped(event: DomainEvent) -> None:
        await rule.apply(event, proceed)

    return wrapped
