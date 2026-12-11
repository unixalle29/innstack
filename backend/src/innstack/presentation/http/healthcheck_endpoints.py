import asyncio

import structlog
from dishka.integrations.fastapi import FromDishka, inject
from fastapi import APIRouter, Request
from pydantic import BaseModel, Field
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import text
from starlette.status import HTTP_200_OK

from innstack.presentation.http.api_responses import SuccessResponse
from innstack.presentation.http.healthcheck_openapi_responses import READINESS_RESPONSES

logger = structlog.get_logger(__name__)

DEPENDENCY_CHECK_TIMEOUT_SECONDS = 1

TAGS = [
    {
        "name": "Healthcheck",
        "description": "Liveness, readiness and dependency status.",
    }
]


HEALTH_ROUTER = APIRouter(tags=["Healthcheck"])


class DependencyStatus(BaseModel):
    status: str = Field(description="Overall dependency status: ok or degraded.")
    postgres: str = Field(description="PostgreSQL status: ok or unavailable.")


async def _check_postgres(session: AsyncSession) -> str:
    try:
        await asyncio.wait_for(session.execute(text("SELECT 1")), timeout=DEPENDENCY_CHECK_TIMEOUT_SECONDS)
    except (SQLAlchemyError, asyncio.TimeoutError) as error:
        logger.warning("postgres_healthcheck_failed", error=type(error).__name__)
        return "unavailable"
    return "ok"


@HEALTH_ROUTER.get(
    "/healthy",
    status_code=HTTP_200_OK,
    summary="Liveness probe",
    description="Returns OK while the HTTP process is running.",
    response_description="The process is alive.",
)
@inject
async def healthy(request: Request) -> SuccessResponse[str]:
    return SuccessResponse(status=HTTP_200_OK, result="OK", path=request.url.path)


@HEALTH_ROUTER.get(
    "/ready",
    status_code=HTTP_200_OK,
    summary="Readiness probe",
    description="Checks that the backend can execute a database query.",
    response_description="The service is ready to receive traffic.",
    responses=READINESS_RESPONSES,
)
@inject
async def ready(request: Request, session: FromDishka[AsyncSession]) -> SuccessResponse[str]:
    await session.execute(text("SELECT 1"))
    return SuccessResponse(status=HTTP_200_OK, result="OK", path=request.url.path)


@HEALTH_ROUTER.get(
    "/ready/dependencies",
    status_code=HTTP_200_OK,
    summary="Dependency status",
    description="Reports PostgreSQL status without removing the instance from rotation.",
    response_description="Overall and per-dependency status.",
    responses=READINESS_RESPONSES,
)
@inject
async def ready_dependencies(request: Request, session: FromDishka[AsyncSession]) -> SuccessResponse[DependencyStatus]:
    postgres = await _check_postgres(session)
    result = DependencyStatus(
        status="ok" if postgres == "ok" else "degraded",
        postgres=postgres,
    )
    return SuccessResponse(status=HTTP_200_OK, result=result, path=request.url.path)
