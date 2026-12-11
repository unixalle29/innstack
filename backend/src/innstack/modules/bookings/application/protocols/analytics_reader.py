from abc import ABC, abstractmethod

from innstack.modules.bookings.application.models.analytics_metrics import (
    AnalyticsAdrFilters,
    AnalyticsAdrMetric,
    AnalyticsBookingsFilters,
    AnalyticsBookingsMetric,
    AnalyticsCompletedBookingsFilters,
    AnalyticsCompletedBookingsMetric,
    AnalyticsHotelBookingsFilters,
    AnalyticsHotelBookingsMetric,
    AnalyticsHotelRevenueFilters,
    AnalyticsHotelRevenueMetric,
    AnalyticsLeadTimeBucket,
    AnalyticsLeadTimeFilters,
    AnalyticsNightsFilters,
    AnalyticsNightsMetric,
    AnalyticsRevenueFilters,
    AnalyticsRevenueMetric,
    AnalyticsRoomBookingsFilters,
    AnalyticsRoomBookingsMetric,
    AnalyticsRoomRevenueFilters,
    AnalyticsRoomRevenueMetric,
    AnalyticsStatusFilters,
    AnalyticsStatusMetric,
)


class AnalyticsReader(ABC):
    @abstractmethod
    async def list_monthly_revenue(self, filters: AnalyticsRevenueFilters) -> tuple[AnalyticsRevenueMetric, ...]: ...
    @abstractmethod
    async def list_monthly_bookings(self, filters: AnalyticsBookingsFilters) -> tuple[AnalyticsBookingsMetric, ...]: ...
    @abstractmethod
    async def list_monthly_completed_bookings(
        self, filters: AnalyticsCompletedBookingsFilters
    ) -> tuple[AnalyticsCompletedBookingsMetric, ...]: ...
    @abstractmethod
    async def list_monthly_nights(self, filters: AnalyticsNightsFilters) -> tuple[AnalyticsNightsMetric, ...]: ...
    @abstractmethod
    async def list_monthly_adr(self, filters: AnalyticsAdrFilters) -> tuple[AnalyticsAdrMetric, ...]: ...
    @abstractmethod
    async def list_statuses(self, filters: AnalyticsStatusFilters) -> tuple[AnalyticsStatusMetric, ...]: ...
    @abstractmethod
    async def list_top_hotels_revenue(
        self, filters: AnalyticsHotelRevenueFilters
    ) -> tuple[AnalyticsHotelRevenueMetric, ...]: ...
    @abstractmethod
    async def list_top_hotels_bookings(
        self, filters: AnalyticsHotelBookingsFilters
    ) -> tuple[AnalyticsHotelBookingsMetric, ...]: ...
    @abstractmethod
    async def list_top_rooms_revenue(
        self, filters: AnalyticsRoomRevenueFilters
    ) -> tuple[AnalyticsRoomRevenueMetric, ...]: ...
    @abstractmethod
    async def list_top_rooms_bookings(
        self, filters: AnalyticsRoomBookingsFilters
    ) -> tuple[AnalyticsRoomBookingsMetric, ...]: ...
    @abstractmethod
    async def list_lead_time(self, filters: AnalyticsLeadTimeFilters) -> tuple[AnalyticsLeadTimeBucket, ...]: ...
