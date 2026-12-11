from logging.config import fileConfig
from os import environ as env

from alembic import context
from sqlalchemy import engine_from_config, pool

from innstack.infrastructure.persistence.database_schema import DATABASE_SCHEMA

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

config.set_main_option(
    "sqlalchemy.url",
    "postgresql+psycopg://{user}:{password}@{host}:{port}/{db}".format(
        user=env.get("DATABASE_USER", "postgres"),
        password=env.get("DATABASE_PASSWORD", "postgres"),
        host=env.get("DATABASE_HOST", "localhost"),
        port=env.get("DATABASE_PORT", "5432"),
        db=env.get("DATABASE_NAME", "innstack"),
    ),
)

target_metadata = DATABASE_SCHEMA


def run_migrations_offline() -> None:
    context.configure(
        url=config.get_main_option("sqlalchemy.url"),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
