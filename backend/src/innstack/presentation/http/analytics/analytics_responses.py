from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field

from innstack.modules.bookings.application.models.analytics_metrics import LeadTimeRange
from innstack.modules.bookings.domain.booking.booking_value_objects import BookingStatus


class AnalyticsMoneyResponse(BaseModel):
    amount: int = Field(description="Amount in rubles.")


class AnalyticsMonthlyRevenueResponse(BaseModel):
    month: date = Field(description="Month start date.")
    revenue: AnalyticsMoneyResponse = Field(description="Completed revenue.")


class AnalyticsMonthlyRevenueListResponse(BaseModel):
    items: list[AnalyticsMonthlyRevenueResponse] = Field(description="Monthly revenue metrics.")


class AnalyticsMonthlyBookingsResponse(BaseModel):
    month: date = Field(description="Month start date.")
    bookings: int = Field(description="Total bookings.")


class AnalyticsMonthlyBookingsListResponse(BaseModel):
    items: list[AnalyticsMonthlyBookingsResponse] = Field(description="Monthly bookings metrics.")


class AnalyticsMonthlyCompletedBookingsResponse(BaseModel):
    month: date = Field(description="Month start date.")
    completed_bookings: int = Field(serialization_alias="completedBookings", description="Completed bookings.")


class AnalyticsMonthlyCompletedBookingsListResponse(BaseModel):
    items: list[AnalyticsMonthlyCompletedBookingsResponse] = Field(description="Monthly completed bookings metrics.")


class AnalyticsMonthlyNightsResponse(BaseModel):
    month: date = Field(description="Month start date.")
    nights: int = Field(description="Completed stay nights.")


class AnalyticsMonthlyNightsListResponse(BaseModel):
    items: list[AnalyticsMonthlyNightsResponse] = Field(description="Monthly nights metrics.")


class AnalyticsMonthlyAdrResponse(BaseModel):
    month: date = Field(description="Month start date.")
    adr: AnalyticsMoneyResponse = Field(description="Average daily rate.")


class AnalyticsMonthlyAdrListResponse(BaseModel):
    items: list[AnalyticsMonthlyAdrResponse] = Field(description="Monthly ADR metrics.")


class AnalyticsStatusResponse(BaseModel):
    status: BookingStatus = Field(description="Booking status.")
    bookings: int = Field(description="Bookings with this status.")


class AnalyticsStatusListResponse(BaseModel):
    items: list[AnalyticsStatusResponse] = Field(description="Status breakdown metrics.")


class AnalyticsHotelRevenueResponse(BaseModel):
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    hotel_name: str = Field(serialization_alias="hotelName", description="Hotel name.")
    revenue: AnalyticsMoneyResponse = Field(description="Completed revenue.")


class AnalyticsHotelRevenueListResponse(BaseModel):
    items: list[AnalyticsHotelRevenueResponse] = Field(description="Top hotels by revenue.")


class AnalyticsHotelBookingsResponse(BaseModel):
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    hotel_name: str = Field(serialization_alias="hotelName", description="Hotel name.")
    bookings: int = Field(description="Total bookings.")


class AnalyticsHotelBookingsListResponse(BaseModel):
    items: list[AnalyticsHotelBookingsResponse] = Field(description="Top hotels by bookings.")


class AnalyticsRoomRevenueResponse(BaseModel):
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    room_id: UUID = Field(serialization_alias="roomId", description="Room identifier.")
    room_name: str = Field(serialization_alias="roomName", description="Room name.")
    revenue: AnalyticsMoneyResponse = Field(description="Completed revenue.")


class AnalyticsRoomRevenueListResponse(BaseModel):
    items: list[AnalyticsRoomRevenueResponse] = Field(description="Top rooms by revenue.")


class AnalyticsRoomBookingsResponse(BaseModel):
    hotel_id: UUID = Field(serialization_alias="hotelId", description="Hotel identifier.")
    room_id: UUID = Field(serialization_alias="roomId", description="Room identifier.")
    room_name: str = Field(serialization_alias="roomName", description="Room name.")
    bookings: int = Field(description="Total bookings.")


class AnalyticsRoomBookingsListResponse(BaseModel):
    items: list[AnalyticsRoomBookingsResponse] = Field(description="Top rooms by bookings.")


class AnalyticsLeadTimeResponse(BaseModel):
    range: LeadTimeRange = Field(description="Lead time range.")
    bookings: int = Field(description="Bookings in this range.")


class AnalyticsLeadTimeListResponse(BaseModel):
    items: list[AnalyticsLeadTimeResponse] = Field(description="Lead time distribution.")
