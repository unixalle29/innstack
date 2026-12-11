from typing import Any

from innstack import (
    DomainEvent,
    DomainEventHandler,
    DomainEventRule,
    UseCase,
    UseCaseHandler,
    UseCaseRule,
)


class HandlerRegistry:
    def __init__(self) -> None:
        self.request_handlers: dict[type[UseCase], type[UseCaseHandler]] = {}
        self.notification_handlers: dict[type[DomainEvent], list[type[DomainEventHandler]]] = {}
        self.use_case_rules: dict[type[UseCase[Any]], list[type[UseCaseRule[Any, Any]]]] = {}
        self.domain_event_rules: dict[type[DomainEvent], list[type[DomainEventRule[Any]]]] = {}

    def get_notification_handlers(self, notification_type: type[DomainEvent]) -> list[type[DomainEventHandler]]:
        return [
            handler
            for notification, handlers in self.notification_handlers.items()
            for handler in handlers
            if issubclass(notification_type, notification)
        ]

    def get_all_request_handlers(self) -> list[type[UseCaseHandler]]:
        return list(self.request_handlers.values())

    def get_all_notifiaction_handlers(self) -> list[type[DomainEventHandler]]:
        return [handler for handlers in self.notification_handlers.values() for handler in handlers]

    def add_request_handler(self, request_type: type[UseCase], request_handler: type[UseCaseHandler]) -> None:
        self.request_handlers[request_type] = request_handler

    def record_domain_event_handlers(
        self, notification_type: type[DomainEvent], *notification_handlers: type[DomainEventHandler]
    ) -> None:
        self.notification_handlers.setdefault(notification_type, []).extend(notification_handlers)

    def get_request_handler(self, request_type: type[UseCase]) -> type[UseCaseHandler] | None:
        return self.request_handlers.get(request_type)

    def add_use_case_rule(
        self, use_case_type: type[UseCase[Any]], *use_case_rules: type[UseCaseRule[Any, Any]]
    ) -> None:
        self.use_case_rules.setdefault(use_case_type, []).extend(use_case_rules)

    def get_use_case_rules(self, use_case_type: type[UseCase[Any]]) -> list[type[UseCaseRule[Any, Any]]]:
        return list(
            dict.fromkeys(
                rule
                for registered_type, rules in self.use_case_rules.items()
                if issubclass(use_case_type, registered_type)
                for rule in rules
            )
        )

    def get_all_use_case_rules(self) -> list[type[UseCaseRule[Any, Any]]]:
        return list(dict.fromkeys(rule for rules in self.use_case_rules.values() for rule in rules))

    def add_domain_event_rule(self, event_type: type[DomainEvent], *rules: type[DomainEventRule[Any]]) -> None:
        self.domain_event_rules.setdefault(event_type, []).extend(rules)

    def get_domain_event_rules(self, event_type: type[DomainEvent]) -> list[type[DomainEventRule[Any]]]:
        return list(
            dict.fromkeys(
                rule
                for registered_type, rules in self.domain_event_rules.items()
                if issubclass(event_type, registered_type)
                for rule in rules
            )
        )

    def get_all_domain_event_rules(self) -> list[type[DomainEventRule[Any]]]:
        return list(dict.fromkeys(rule for rules in self.domain_event_rules.values() for rule in rules))
