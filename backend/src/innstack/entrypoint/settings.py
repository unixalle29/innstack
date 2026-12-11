from os import environ as env

from pydantic import BaseModel, Field


class PostgresSettings(BaseModel):
    host: str = Field(alias="DATABASE_HOST", default="localhost")
    port: str = Field(alias="DATABASE_PORT", default="5432")
    login: str = Field(alias="DATABASE_USER", default="postgres")
    password: str = Field(alias="DATABASE_PASSWORD", default="postgres")
    database: str = Field(alias="DATABASE_NAME", default="innstack")
    pool_size: str = Field(alias="DATABASE_POOL_SIZE", default="5")
    max_overflow: str = Field(alias="DATABASE_MAX_OVERFLOW", default="10")
    pool_timeout: str = Field(alias="DATABASE_POOL_TIMEOUT", default="30")
    pool_recycle: str = Field(alias="DATABASE_POOL_RECYCLE", default="1800")

    @property
    def postgres_dsn(self) -> str:
        return f"postgresql+psycopg://{self.login}:{self.password}@{self.host}:{self.port}/{self.database}"


class JwtSettings(BaseModel):
    secret: str = Field(alias="AUTH_TOKEN_SECRET", default="secret")
    algorithm: str = Field(alias="AUTH_TOKEN_ALGORITHM", default="HS256")


class MediaStorageSettings(BaseModel):
    backend: str = Field(alias="MEDIA_STORAGE_BACKEND", default="s3")
    endpoint_url: str = Field(alias="S3_ENDPOINT_URL", default="https://s3.amazonaws.com")
    access_key: str = Field(alias="S3_ACCESS_KEY", default="")
    secret_key: str = Field(alias="S3_SECRET_KEY", default="")
    bucket: str = Field(alias="S3_BUCKET", default="innstack")
    region: str = Field(alias="S3_REGION", default="us-east-1")
    download_url_ttl_seconds: str = Field(alias="MEDIA_DOWNLOAD_URL_TTL_SECONDS", default="300")
    local_path: str = Field(alias="MEDIA_LOCAL_STORAGE_PATH", default="/app/media")


class HttpSettings(BaseModel):
    trusted_proxy_networks: str = Field(alias="TRUSTED_PROXY_NETWORKS", default="172.30.0.0/24")


class DadataSettings(BaseModel):
    host: str = Field(alias="DADATA_HOST", default="https://suggestions.dadata.ru")
    api_key: str = Field(alias="DADATA_API_KEY", default="")


class Settings(BaseModel):
    postgres: PostgresSettings = Field(default_factory=lambda: PostgresSettings(**env))
    jwt: JwtSettings = Field(default_factory=lambda: JwtSettings(**env))
    http: HttpSettings = Field(default_factory=lambda: HttpSettings(**env))
    dadata: DadataSettings = Field(default_factory=lambda: DadataSettings(**env))
    media_storage: MediaStorageSettings = Field(default_factory=lambda: MediaStorageSettings(**env))
