from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_FILE = BASE_DIR / ".env"

if not ENV_FILE.exists():
    raise FileNotFoundError(
        f".env file not found at {ENV_FILE}. "
        "Create a file named '.env' inside backend/ and add your MONGODB_URI."
    )


class Settings(BaseSettings):
    MONGODB_URI: str  # Required: no localhost fallback
    MONGO_DB_NAME: str = "bhagavad_gita_db"
    GEMINI_API_KEY: str = ""
    DATASET_DIR: str = "../bhagavad-gita-dataset-main/dataset"
    AUDIO_CACHE_DIR: str = "./audio_cache"

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
Path(settings.AUDIO_CACHE_DIR).mkdir(parents=True, exist_ok=True)