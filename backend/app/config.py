import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "SmartPFE"
    VERSION: str = "2.2.0"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "smartpfe-super-secret-key-development-2026-sdlc"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./smartpfe.db")
    
    # Upload directories
    UPLOAD_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
    DELIVERABLES_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads", "deliverables")
    JUSTIFICATIONS_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads", "justifications")
    ATTACHMENTS_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads", "attachments")

    # Thresholds / Rules
    MAX_GROUPS_PER_SUPERVISOR_DEFAULT: int = 5
    MAX_DEFENSES_PER_DAY_DEFAULT: int = 6
    SIMILARITY_THRESHOLD_WARNING: float = 0.55
    SIMILARITY_THRESHOLD_BLOCK: float = 0.85

    class Config:
        env_file = ".env"
        extra = "allow"

settings = Settings()

# Ensure upload directories exist
for path in [settings.UPLOAD_DIR, settings.DELIVERABLES_DIR, settings.JUSTIFICATIONS_DIR, settings.ATTACHMENTS_DIR]:
    os.makedirs(path, exist_ok=True)
