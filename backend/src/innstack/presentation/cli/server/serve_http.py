import typer
import uvicorn
from asgi_monitor.logging.uvicorn import build_uvicorn_log_config

from innstack.entrypoint.settings import Settings


def serve_http(
    port: str = typer.Option("8000", help="uvicorn port"),
    host: str = typer.Option("0.0.0.0", help="uvicorn host"),  # noqa: S104
    workers: int = typer.Option(4, min=1, help="uvicorn workers"),
    target: str = typer.Option("innstack.entrypoint.application:create_http_application", help="asgi app target"),
) -> None:
    url = typer.style(f"http://{host}:{port}", bold=True)
    typer.echo(f"  {typer.style('Starting', fg=typer.colors.GREEN, bold=True)} on {url}\n")
    uvicorn.run(
        app=target,
        host=host,
        port=int(port),
        factory=True,
        workers=workers,
        timeout_worker_healthcheck=120,
        proxy_headers=True,
        forwarded_allow_ips=Settings().http.trusted_proxy_networks,
        log_config=build_uvicorn_log_config(json_format=False, include_trace=True),
    )
