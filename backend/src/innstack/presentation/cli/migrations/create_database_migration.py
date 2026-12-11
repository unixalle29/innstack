from typing import TYPE_CHECKING

import typer
from alembic.command import revision as make_migration
from alembic.config import Config as AlembicConfig

if TYPE_CHECKING:
    from alembic.config import Config as AlembicConfig


def create_database_migration(
    ctx: typer.Context,
    message: str = typer.Option(None, "--message", help="message for making migration"),
) -> None:
    alembic_config: AlembicConfig = ctx.obj
    typer.echo(f"  Generating migration{f': {typer.style(message, bold=True)}' if message else ''}...")
    make_migration(config=alembic_config, autogenerate=True, message=message)
    typer.echo(typer.style("  Migration created successfully.", fg=typer.colors.GREEN, bold=True))
