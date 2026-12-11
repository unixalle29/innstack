from innstack.entrypoint.mediator.handler_registry import HandlerRegistry
from innstack.modules.bookings.application.commands.cancel_booking import (
    CancelBookingCommand,
    CancelBookingHandler,
)
from innstack.modules.bookings.application.commands.complete_booking import (
    CompleteBookingCommand,
    CompleteBookingHandler,
)
from innstack.modules.bookings.application.commands.create_booking import CreateBookingCommand, CreateBookingHandler
from innstack.modules.bookings.application.queries.analytics.get_lead_time import GetLeadTimeHandler, GetLeadTimeQuery
from innstack.modules.bookings.application.queries.analytics.get_monthly_adr import (
    GetMonthlyAdrHandler,
    GetMonthlyAdrQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_bookings import (
    GetMonthlyBookingsHandler,
    GetMonthlyBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_completed_bookings import (
    GetMonthlyCompletedBookingsHandler,
    GetMonthlyCompletedBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_nights import (
    GetMonthlyNightsHandler,
    GetMonthlyNightsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_monthly_revenue import (
    GetMonthlyRevenueHandler,
    GetMonthlyRevenueQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_status_breakdown import (
    GetStatusBreakdownHandler,
    GetStatusBreakdownQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_hotels_bookings import (
    GetTopHotelsBookingsHandler,
    GetTopHotelsBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_hotels_revenue import (
    GetTopHotelsRevenueHandler,
    GetTopHotelsRevenueQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_rooms_bookings import (
    GetTopRoomsBookingsHandler,
    GetTopRoomsBookingsQuery,
)
from innstack.modules.bookings.application.queries.analytics.get_top_rooms_revenue import (
    GetTopRoomsRevenueHandler,
    GetTopRoomsRevenueQuery,
)
from innstack.modules.bookings.application.queries.get_all_bookings import GetAllBookingsHandler, GetAllBookingsQuery
from innstack.modules.bookings.application.queries.get_booking import GetBookingHandler, GetBookingQuery
from innstack.modules.bookings.application.queries.get_bookings import GetBookingsHandler, GetBookingsQuery
from innstack.modules.bookings.application.queries.get_occupied_room_ids import (
    GetOccupiedRoomIdsHandler,
    GetOccupiedRoomIdsQuery,
)
from innstack.modules.catalog.application.commands.complete_asset import (
    CompleteAssetCommand,
    CompleteAssetHandler,
)
from innstack.modules.catalog.application.commands.create_hotel import CreateHotelCommand, CreateHotelHandler
from innstack.modules.catalog.application.commands.create_room import CreateRoomCommand, CreateRoomHandler
from innstack.modules.catalog.application.commands.delete_asset import (
    DeleteAssetCommand,
    DeleteAssetHandler,
)
from innstack.modules.catalog.application.commands.reserve_asset import (
    ReserveAssetCommand,
    ReserveAssetHandler,
)
from innstack.modules.catalog.application.commands.update_hotel import UpdateHotelCommand, UpdateHotelHandler
from innstack.modules.catalog.application.commands.update_room import UpdateRoomCommand, UpdateRoomHandler
from innstack.modules.catalog.application.queries.get_address_suggestions import (
    GetAddressSuggestionsHandler,
    GetAddressSuggestionsQuery,
)
from innstack.modules.catalog.application.queries.get_catalog_asset_download import (
    GetCatalogAssetDownloadHandler,
    GetCatalogAssetDownloadQuery,
)
from innstack.modules.catalog.application.queries.get_catalog_assets import (
    GetCatalogAssetsByTargetHandler,
    GetCatalogAssetsByTargetQuery,
)
from innstack.modules.catalog.application.queries.get_city_suggestions import (
    GetCitySuggestionsHandler,
    GetCitySuggestionsQuery,
)
from innstack.modules.catalog.application.queries.get_hotel import GetHotelHandler, GetHotelQuery
from innstack.modules.catalog.application.queries.get_hotel_map import GetHotelMapHandler, GetHotelMapQuery
from innstack.modules.catalog.application.queries.get_hotels import GetHotelsHandler, GetHotelsQuery
from innstack.modules.catalog.application.queries.get_room import GetRoomHandler, GetRoomQuery
from innstack.modules.catalog.application.queries.get_room_map import GetRoomMapHandler, GetRoomMapQuery
from innstack.modules.catalog.application.queries.get_rooms import GetRoomsHandler, GetRoomsQuery
from innstack.modules.favorites.application.commands.add_favorite import AddFavoriteCommand, AddFavoriteHandler
from innstack.modules.favorites.application.commands.remove_favorite import RemoveFavoriteCommand, RemoveFavoriteHandler
from innstack.modules.favorites.application.queries.get_favorite import GetFavoriteHandler, GetFavoriteQuery
from innstack.modules.favorites.application.queries.get_favorite_by_room import (
    GetFavoriteByRoomHandler,
    GetFavoriteByRoomQuery,
)
from innstack.modules.favorites.application.queries.get_favorites import GetFavoritesHandler, GetFavoritesQuery
from innstack.modules.identity.application.commands.authenticate_account import (
    AuthenticateAccountCommand,
    AuthenticateAccountHandler,
)
from innstack.modules.identity.application.commands.register_account import (
    RegisterAccountCommand,
    RegisterAccountHandler,
)
from innstack.modules.identity.application.commands.renew_session import RenewSessionCommand, RenewSessionHandler
from innstack.modules.identity.application.commands.update_account_profile import (
    UpdateAccountProfileCommand,
    UpdateAccountProfileHandler,
)
from innstack.modules.identity.application.commands.update_account_role import (
    UpdateAccountRoleCommand,
    UpdateAccountRoleHandler,
)
from innstack.modules.identity.application.commands.update_password import UpdatePasswordCommand, UpdatePasswordHandler
from innstack.modules.identity.application.queries.get_account import GetAccountHandler, GetAccountQuery
from innstack.modules.identity.application.queries.get_accounts import GetAccountsHandler, GetAccountsQuery
from innstack.modules.identity.application.queries.get_authenticated_account import (
    GetAuthenticatedAccountHandler,
    GetAuthenticatedAccountQuery,
)
from innstack.modules.reviews.application.commands.create_review import CreateReviewCommand, CreateReviewHandler
from innstack.modules.reviews.application.queries.get_reviews import GetReviewsHandler, GetReviewsQuery


def build_handler_registry() -> HandlerRegistry:
    registry = HandlerRegistry()
    registry.add_request_handler(GetCatalogAssetsByTargetQuery, GetCatalogAssetsByTargetHandler)
    registry.add_request_handler(GetCatalogAssetDownloadQuery, GetCatalogAssetDownloadHandler)
    registry.add_request_handler(ReserveAssetCommand, ReserveAssetHandler)
    registry.add_request_handler(CompleteAssetCommand, CompleteAssetHandler)
    registry.add_request_handler(DeleteAssetCommand, DeleteAssetHandler)
    registry.add_request_handler(CreateHotelCommand, CreateHotelHandler)
    registry.add_request_handler(CreateRoomCommand, CreateRoomHandler)
    registry.add_request_handler(UpdateHotelCommand, UpdateHotelHandler)
    registry.add_request_handler(UpdateRoomCommand, UpdateRoomHandler)
    registry.add_request_handler(GetCitySuggestionsQuery, GetCitySuggestionsHandler)
    registry.add_request_handler(GetAddressSuggestionsQuery, GetAddressSuggestionsHandler)
    registry.add_request_handler(CreateBookingCommand, CreateBookingHandler)
    registry.add_request_handler(CancelBookingCommand, CancelBookingHandler)
    registry.add_request_handler(CompleteBookingCommand, CompleteBookingHandler)
    registry.add_request_handler(GetBookingsQuery, GetBookingsHandler)
    registry.add_request_handler(GetAllBookingsQuery, GetAllBookingsHandler)
    registry.add_request_handler(GetBookingQuery, GetBookingHandler)
    registry.add_request_handler(GetOccupiedRoomIdsQuery, GetOccupiedRoomIdsHandler)
    analytics_handlers = (
        (GetMonthlyRevenueQuery, GetMonthlyRevenueHandler),
        (GetMonthlyBookingsQuery, GetMonthlyBookingsHandler),
        (GetMonthlyCompletedBookingsQuery, GetMonthlyCompletedBookingsHandler),
        (GetMonthlyNightsQuery, GetMonthlyNightsHandler),
        (GetMonthlyAdrQuery, GetMonthlyAdrHandler),
        (GetStatusBreakdownQuery, GetStatusBreakdownHandler),
        (GetTopHotelsRevenueQuery, GetTopHotelsRevenueHandler),
        (GetTopHotelsBookingsQuery, GetTopHotelsBookingsHandler),
        (GetTopRoomsRevenueQuery, GetTopRoomsRevenueHandler),
        (GetTopRoomsBookingsQuery, GetTopRoomsBookingsHandler),
        (GetLeadTimeQuery, GetLeadTimeHandler),
    )
    for query, handler in analytics_handlers:
        registry.add_request_handler(query, handler)
    registry.add_request_handler(GetFavoritesQuery, GetFavoritesHandler)
    registry.add_request_handler(GetFavoriteQuery, GetFavoriteHandler)
    registry.add_request_handler(GetFavoriteByRoomQuery, GetFavoriteByRoomHandler)
    registry.add_request_handler(AddFavoriteCommand, AddFavoriteHandler)
    registry.add_request_handler(RemoveFavoriteCommand, RemoveFavoriteHandler)
    registry.add_request_handler(GetHotelQuery, GetHotelHandler)
    registry.add_request_handler(GetHotelsQuery, GetHotelsHandler)
    registry.add_request_handler(GetHotelMapQuery, GetHotelMapHandler)
    registry.add_request_handler(GetRoomsQuery, GetRoomsHandler)
    registry.add_request_handler(GetRoomMapQuery, GetRoomMapHandler)
    registry.add_request_handler(GetRoomQuery, GetRoomHandler)
    registry.add_request_handler(RegisterAccountCommand, RegisterAccountHandler)
    registry.add_request_handler(AuthenticateAccountCommand, AuthenticateAccountHandler)
    registry.add_request_handler(RenewSessionCommand, RenewSessionHandler)
    registry.add_request_handler(UpdateAccountProfileCommand, UpdateAccountProfileHandler)
    registry.add_request_handler(UpdateAccountRoleCommand, UpdateAccountRoleHandler)
    registry.add_request_handler(UpdatePasswordCommand, UpdatePasswordHandler)
    registry.add_request_handler(GetAccountQuery, GetAccountHandler)
    registry.add_request_handler(GetAccountsQuery, GetAccountsHandler)
    registry.add_request_handler(GetAuthenticatedAccountQuery, GetAuthenticatedAccountHandler)
    registry.add_request_handler(CreateReviewCommand, CreateReviewHandler)
    registry.add_request_handler(GetReviewsQuery, GetReviewsHandler)
    return registry
