from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import typer
from alembic.config import Config as AlembicConfig
from asgi_monitor.integrations.fastapi import MetricsConfig, setup_metrics
from asgi_monitor.logging import configure_logging
from dishka import make_async_container
from dishka.integrations.fastapi import FastapiProvider, setup_dishka
from fastapi import FastAPI

from innstack.entrypoint.providers.http_application_provider import HttpApplicationProvider
from innstack.entrypoint.providers.http_bookings_provider import HttpBookingsModuleProvider
from innstack.entrypoint.providers.http_catalog_provider import HttpCatalogModuleProvider
from innstack.entrypoint.providers.http_favorites_provider import HttpFavoritesModuleProvider
from innstack.entrypoint.providers.http_identity_provider import HttpIdentityModuleProvider
from innstack.entrypoint.providers.http_reviews_provider import HttpReviewsModuleProvider
from innstack.entrypoint.settings import Settings
from innstack.infrastructure.persistence.orm_mappings import configure_orm_mappings
from innstack.presentation.cli.banner import BANNER
from innstack.presentation.cli.migrations.apply_database_migrations import apply_database_migrations
from innstack.presentation.cli.migrations.create_database_migration import create_database_migration
from innstack.presentation.cli.server.serve_http import serve_http
from innstack.presentation.http.analytics.analytics_endpoints import ANALYTICS_ROUTER
from innstack.presentation.http.bookings.booking_endpoints import BOOKING_ROUTER
from innstack.presentation.http.catalog.address_suggestion_endpoints import ADDRESS_SUGGESTION_ROUTER
from innstack.presentation.http.catalog.catalog_asset_endpoints import CATALOG_ASSET_ROUTER
from innstack.presentation.http.catalog.city_suggestion_endpoints import CITY_SUGGESTION_ROUTER
from innstack.presentation.http.catalog.hotel_endpoints import HOTEL_ROUTER
from innstack.presentation.http.catalog.room_endpoints import ROOM_ROUTER
from innstack.presentation.http.exception_handlers import register_http_exception_handlers
from innstack.presentation.http.favorites.favorite_endpoints import FAVORITE_ROUTER
from innstack.presentation.http.healthcheck_endpoints import HEALTH_ROUTER
from innstack.presentation.http.identity.account_endpoints import ACCOUNT_ROUTER
from innstack.presentation.http.identity.authentication_endpoints import AUTHENTICATION_ROUTER
from innstack.presentation.http.openapi_tags import OPENAPI_TAGS
from innstack.presentation.http.reviews.review_endpoints import REVIEW_ROUTER

config, alembic_config = Settings(), AlembicConfig()
alembic_path = str(Path(__file__).parent.parent / "infrastructure" / "persistence" / "alembic")
alembic_config.set_main_option(name="script_location", value=alembic_path)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    yield
    await app.state.dishka_container.close()


def create_http_application() -> FastAPI:
    configure_orm_mappings()
    configure_logging(level="INFO", json_format=False, include_trace=False)
    fastapi_app = FastAPI(
        title="InnStack API",
        version="0.1.0",
        description="InnStack HTTP API.",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url=None,
        openapi_tags=OPENAPI_TAGS,
        swagger_ui_parameters={
            "persistAuthorization": True,
            "displayRequestDuration": True,
            "filter": True,
            "tryItOutEnabled": True,
        },
    )
    setup_metrics(fastapi_app, MetricsConfig(app_name="innstack"))
    fastapi_container = make_async_container(
        HttpApplicationProvider(),
        HttpIdentityModuleProvider(),
        HttpCatalogModuleProvider(),
        HttpFavoritesModuleProvider(),
        HttpBookingsModuleProvider(),
        HttpReviewsModuleProvider(),
        FastapiProvider(),
        context={Settings: config},
    )
    setup_dishka(container=fastapi_container, app=fastapi_app)
    fastapi_app.include_router(router=HEALTH_ROUTER)
    fastapi_app.include_router(router=AUTHENTICATION_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=ACCOUNT_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=CITY_SUGGESTION_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=ADDRESS_SUGGESTION_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=CATALOG_ASSET_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=HOTEL_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=ROOM_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=FAVORITE_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=BOOKING_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=ANALYTICS_ROUTER, prefix="/api/v1")
    fastapi_app.include_router(router=REVIEW_ROUTER, prefix="/api/v1")
    register_http_exception_handlers(app=fastapi_app)
    return fastapi_app


def configure_alembic(ctx: typer.Context) -> None:
    ctx.obj = alembic_config


def create_command_line_application() -> None:
    typer.echo(BANNER)
    typer_app = typer.Typer(help="InnStack CLI", no_args_is_help=True)
    typer_app.callback()(configure_alembic)

    migration_app = typer.Typer(help="Database migrations", no_args_is_help=True)
    migration_app.command(name="create-database-migration")(create_database_migration)
    migration_app.command(name="apply-database-migrations")(apply_database_migrations)
    typer_app.add_typer(migration_app, name="migration")

    server_app = typer.Typer(help="Server", no_args_is_help=True)
    server_app.command(name="serve-http")(serve_http)
    typer_app.add_typer(server_app, name="server")

    typer_app()
