"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for LlamaFlow API."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    llamaflow_mode: Literal["demo", "live"] = Field(
        default="demo",
        description="Inference mode: 'demo' (zero-key deterministic) or 'live' (OpenAI-compatible Meta Llama).",
    )
    llama_base_url: str = Field(
        default="http://localhost:11434/v1",
        description="OpenAI-compatible base URL for Meta Llama / Llama Stack / Ollama / Groq / Together.",
    )
    llama_api_key: str = Field(
        default="",
        description="Optional API key for hosted OpenAI-compatible Llama providers.",
    )
    llama_model: str = Field(
        default="llama-3.3-70b-instruct",
        description="Primary Meta Llama model identifier.",
    )
    llama_guard_model: str = Field(
        default="llama-guard-3-8b",
        description="Meta Llama Guard model identifier for live safety audits.",
    )
    llamaflow_db_path: str = Field(
        default="llamaflow.db",
        description="SQLite database path or ':memory:' for ephemeral runs.",
    )
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
