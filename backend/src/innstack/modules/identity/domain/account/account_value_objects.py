from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class GuestProfile:
    last_name: str
    first_name: str
    middle_name: str
    phone: str
    age: int
