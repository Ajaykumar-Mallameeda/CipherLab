from urllib.parse import urlsplit

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    environment: str = "development"
    database_url: str = "postgresql+psycopg://cipherlab:cipherlab@localhost:5432/cipherlab"
    public_origin: str = "http://localhost:3000"
    dev_auth: bool = False
    session_secret: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""

    @model_validator(mode="after")
    def validate_security(self):
        if self.environment not in {"development", "test", "production"}:
            raise ValueError("Invalid environment")
        origin = urlsplit(self.public_origin)
        if (
            origin.scheme not in {"http", "https"}
            or not origin.hostname
            or origin.username is not None
            or origin.password is not None
            or origin.path
            or origin.query
            or origin.fragment
            or self.public_origin != f"{origin.scheme}://{origin.netloc}"
        ):
            raise ValueError("PUBLIC_ORIGIN must be a canonical HTTP(S) origin")
        if self.environment == "production" and (
            self.dev_auth
            or len(self.session_secret) < 32
            or origin.scheme != "https"
        ):
            raise ValueError(
                "Production requires HTTPS, strong session secret and disabled dev auth"
            )
        if bool(self.google_client_id) != bool(self.google_client_secret):
            raise ValueError("Both Google credentials are required")
        if self.google_client_id and len(self.session_secret) < 32:
            raise ValueError("Google login requires a strong session secret")
        return self


settings = Settings()
