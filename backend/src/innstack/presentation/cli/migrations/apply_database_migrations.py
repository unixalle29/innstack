from typing import TYPE_CHECKING

import typer
from alembic.command import upgrade as upgrade_migration
from alembic.config import Config as AlembicConfig

if TYPE_CHECKING:
    from alembic.config import Config as AlembicConfig


def apply_database_migrations(
    ctx: typer.Context,
    revision: str = typer.Option("head", help="alembic revision"),
) -> None:
    alembic_config: AlembicConfig = ctx.obj
    typer.echo(f"  Running migrations to {typer.style(revision, bold=True)}...")
    upgrade_migration(config=alembic_config, revision=revision)
    typer.echo(typer.style("  Migrations applied successfully.", fg=typer.colors.GREEN, bold=True))
