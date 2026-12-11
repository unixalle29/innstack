from innstack.presentation.http.analytics.analytics_endpoints import TAGS as ANALYTICS_TAGS
from innstack.presentation.http.bookings.booking_endpoints import TAGS as BOOKING_TAGS
from innstack.presentation.http.catalog.address_suggestion_endpoints import TAGS as CATALOG_ADDRESS_TAGS
from innstack.presentation.http.catalog.catalog_asset_endpoints import TAGS as CATALOG_ASSET_TAGS
from innstack.presentation.http.catalog.city_suggestion_endpoints import TAGS as CATALOG_CITY_TAGS
from innstack.presentation.http.catalog.hotel_endpoints import TAGS as CATALOG_HOTEL_TAGS
from innstack.presentation.http.catalog.room_endpoints import TAGS as CATALOG_ROOM_TAGS
from innstack.presentation.http.favorites.favorite_endpoints import TAGS as FAVORITE_TAGS
from innstack.presentation.http.healthcheck_endpoints import TAGS as HEALTHCHECK_TAGS
from innstack.presentation.http.identity.account_endpoints import TAGS as IDENTITY_ACCOUNT_TAGS
from innstack.presentation.http.identity.authentication_endpoints import TAGS as IDENTITY_AUTHENTICATION_TAGS
from innstack.presentation.http.reviews.review_endpoints import TAGS as REVIEW_TAGS

OPENAPI_TAGS = [
    *HEALTHCHECK_TAGS,
    *CATALOG_CITY_TAGS,
    *CATALOG_ADDRESS_TAGS,
    *CATALOG_ASSET_TAGS,
    *CATALOG_HOTEL_TAGS,
    *CATALOG_ROOM_TAGS,
    *FAVORITE_TAGS,
    *BOOKING_TAGS,
    *ANALYTICS_TAGS,
    *IDENTITY_AUTHENTICATION_TAGS,
    *IDENTITY_ACCOUNT_TAGS,
    *REVIEW_TAGS,
]
