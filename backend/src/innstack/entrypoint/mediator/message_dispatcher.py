from typing import TypeVar

from innstack import DependencyResolver, DomainEvent, DomainEventPublisher, UseCase, UseCaseBus
from innstack.entrypoint.mediator.domain_event_rule_chain import build_domain_event_rule_chain
from innstack.entrypoint.mediator.handler_registry import HandlerRegistry
from innstack.entrypoint.mediator.use_case_rule_chain import build_use_case_rule_chain

TRes = TypeVar("TRes")


class MessageDispatcher(UseCaseBus, DomainEventPublisher):
    def __init__(self, resolver: DependencyResolver, registry: HandlerRegistry) -> None:
        self._resolver = resolver
        self._registry = registry

    async def send(self, request: UseCase[TRes]) -> TRes:
        request_type = type(request)
        handler_class = self._registry.get_request_handler(request_type)
        if not handler_class:
            raise KeyError(f"No handler registered for {request_type}")

        handler = await self._resolver.resolve(handler_class)
        rules = [
            await self._resolver.resolve(rule_type) for rule_type in self._registry.get_use_case_rules(request_type)
        ]
        execute_use_case = build_use_case_rule_chain(handler=handler, rules=rules)
        return await execute_use_case(request)  # type: ignore[no-any-return]

    async def publish(self, notification: DomainEvent) -> None:
        notification_type = type(notification)
        handler_classes = self._registry.get_notification_handlers(notification_type)
        for handler_class in handler_classes:
            handler = await self._resolver.resolve(handler_class)
            rules = [
                await self._resolver.resolve(rule_type)
                for rule_type in self._registry.get_domain_event_rules(notification_type)
            ]
            execute_event = build_domain_event_rule_chain(handler=handler, rules=rules)
            await execute_event(notification)
