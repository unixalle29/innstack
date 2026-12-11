from dataclasses import dataclass
from datetime import date
from enum import IntEnum
from uuid import UUID

from innstack import Money
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus


@dataclass(slots=True, frozen=True)
class AnalyticsRevenueFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    room_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsBookingsFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    room_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsCompletedBookingsFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    room_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsNightsFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    room_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsAdrFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    room_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsStatusFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    room_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsHotelRevenueFilters:
    date_from: date
    date_to: date
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsHotelBookingsFilters:
    date_from: date
    date_to: date
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsRoomRevenueFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsRoomBookingsFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsLeadTimeFilters:
    date_from: date
    date_to: date
    hotel_id: UUID | None = None
    room_id: UUID | None = None
    account_id: UUID | None = None


@dataclass(slots=True, frozen=True)
class AnalyticsRevenueMetric:
    month: date
    revenue: Money


@dataclass(slots=True, frozen=True)
class AnalyticsBookingsMetric:
    month: date
    bookings: int


@dataclass(slots=True, frozen=True)
class AnalyticsCompletedBookingsMetric:
    month: date
    completed_bookings: int


@dataclass(slots=True, frozen=True)
class AnalyticsNightsMetric:
    month: date
    nights: int


@dataclass(slots=True, frozen=True)
class AnalyticsAdrMetric:
    month: date
    adr: Money


@dataclass(slots=True, frozen=True)
class AnalyticsStatusMetric:
    status: BookingStatus
    bookings: int


@dataclass(slots=True, frozen=True)
class AnalyticsHotelRevenueMetric:
    hotel_id: UUID
    hotel_name: str
    revenue: Money


@dataclass(slots=True, frozen=True)
class AnalyticsHotelBookingsMetric:
    hotel_id: UUID
    hotel_name: str
    bookings: int


@dataclass(slots=True, frozen=True)
class AnalyticsRoomRevenueMetric:
    hotel_id: UUID
    room_id: UUID
    room_name: str
    revenue: Money


@dataclass(slots=True, frozen=True)
class AnalyticsRoomBookingsMetric:
    hotel_id: UUID
    room_id: UUID
    room_name: str
    bookings: int


class LeadTimeRange(IntEnum):
    UP_TO_3_DAYS = 0
    FROM_4_TO_7_DAYS = 1
    FROM_8_TO_14_DAYS = 2
    FROM_15_TO_30_DAYS = 3
    FROM_31_DAYS = 4


@dataclass(slots=True, frozen=True)
class AnalyticsLeadTimeBucket:
    range: LeadTimeRange
    bookings: int
