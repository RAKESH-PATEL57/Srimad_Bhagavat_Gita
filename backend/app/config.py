from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"


class Settings(BaseSettings):
    MONGODB_URI: str  # Required: set in backend/.env locally or in host env vars
    MONGO_DB_NAME: str = "bhagavad_gita_db"
    GEMINI_API_KEY: str = ""
    DATASET_DIR: str = "../bhagavad-gita-dataset-main/dataset"
    AUDIO_CACHE_DIR: str = "./audio_cache"

    model_config = SettingsConfigDict(
        # Load backend/.env if present (local dev); on hosts use real env vars.
        env_file=str(ENV_FILE) if ENV_FILE.exists() else None,
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
Path(settings.AUDIO_CACHE_DIR).mkdir(parents=True, exist_ok=True)
