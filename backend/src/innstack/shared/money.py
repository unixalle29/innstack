from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Money:
    amount: int
