from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    NODE_ENV: str = "development"
    PORT: int = 5000
    DATABASE_URL: str
    JWT_SECRET: str = "dev-secret-change-in-prod"
    CORS_ORIGIN: str = "http://localhost:5175"
    MAINTENANCE_MODE: bool = False
    MAINTENANCE_BYPASS_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
        if self.NODE_ENV.lower() == "production":
            if self.JWT_SECRET == "dev-secret-change-in-prod" or len(self.JWT_SECRET.encode("utf-8")) < 32:
                raise ValueError("JWT_SECRET must be set to a 32+ byte secret in production")
        return self

    @property
    def async_database_url(self) -> str:
        url = self.DATABASE_URL
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+asyncpg://", 1)
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+asyncpg://", 1)
        return url


settings = Settings()
