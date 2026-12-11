from typing import Any

from sqlalchemy.orm import CompositeProperty, Mapper
from sqlalchemy.sql.elements import ColumnElement
from sqlalchemy.sql.expression import ColumnOperators


class BookingReservationComparator(ColumnOperators):
    def __init__(self, prop: CompositeProperty[Any], mapper: Mapper[Any]) -> None:
        self._hotel_id, self._room_id, self._check_in, self._check_out = prop.columns

    @property
    def hotel_id(self) -> ColumnElement[Any]:
        return self._hotel_id

    @property
    def room_id(self) -> ColumnElement[Any]:
        return self._room_id

    @property
    def check_in(self) -> ColumnElement[Any]:
        return self._check_in

    @property
    def check_out(self) -> ColumnElement[Any]:
        return self._check_out


class ReviewAuthorComparator(ColumnOperators):
    def __init__(self, prop: CompositeProperty[Any], mapper: Mapper[Any]) -> None:
        self._account_id, self._name = prop.columns

    @property
    def account_id(self) -> ColumnElement[Any]:
        return self._account_id

    @property
    def name(self) -> ColumnElement[Any]:
        return self._name
