from collections.abc import AsyncIterable

from dishka import AsyncContainer, Provider, Scope, WithParents, alias, from_context, provide, provide_all
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine

from innstack import DependencyResolver, UnitOfWork
from innstack.entrypoint.mediator.dependency_resolver import DishkaDependencyResolver
from innstack.entrypoint.mediator.handler_registration import build_handler_registry
from innstack.entrypoint.mediator.handler_registry import HandlerRegistry
from innstack.entrypoint.mediator.message_dispatcher import MessageDispatcher
from innstack.entrypoint.settings import Settings

HANDLER_REGISTRY = build_handler_registry()


class HttpApplicationProvider(Provider):
    config = from_context(Settings, scope=Scope.APP)

    @provide(scope=Scope.APP, provides=HandlerRegistry)
    def handler_registry(self) -> HandlerRegistry:
        return HANDLER_REGISTRY

    @provide(scope=Scope.APP, provides=AsyncClient)
    async def http_client(self) -> AsyncIterable[AsyncClient]:
        async with AsyncClient(timeout=30) as client:
            yield client

    @provide(scope=Scope.APP, provides=AsyncEngine)
    async def engine(self, config: Settings) -> AsyncIterable[AsyncEngine]:
        engine = create_async_engine(
            config.postgres.postgres_dsn,
            pool_size=int(config.postgres.pool_size),
            max_overflow=int(config.postgres.max_overflow),
            pool_timeout=int(config.postgres.pool_timeout),
            pool_recycle=int(config.postgres.pool_recycle),
            pool_pre_ping=True,
        )
        try:
            yield engine
        finally:
            await engine.dispose()

    @provide(scope=Scope.APP, provides=async_sessionmaker[AsyncSession])
    def sessionmaker(self, engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
        return async_sessionmaker(bind=engine, expire_on_commit=False, class_=AsyncSession)

    @provide(scope=Scope.REQUEST, provides=WithParents[DishkaDependencyResolver])
    def dependency_resolver(self, container: AsyncContainer) -> WithParents[DishkaDependencyResolver]:
        return DishkaDependencyResolver(container=container)

    @provide(scope=Scope.REQUEST, provides=WithParents[MessageDispatcher])
    def message_dispatcher(
        self,
        resolver: DependencyResolver,
        registry: HandlerRegistry,
    ) -> WithParents[MessageDispatcher]:
        return MessageDispatcher(resolver=resolver, registry=registry)

    @provide(scope=Scope.REQUEST, provides=AsyncSession)
    async def session(self, sessionmaker: async_sessionmaker[AsyncSession]) -> AsyncIterable[AsyncSession]:
        async with sessionmaker() as session:
            yield session

    transaction_manager = alias(source=AsyncSession, provides=UnitOfWork)
    request_handlers = provide_all(*HANDLER_REGISTRY.get_all_request_handlers(), scope=Scope.REQUEST)
