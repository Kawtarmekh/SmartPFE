from sqlalchemy import create_engine, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

# For SQLite, check_same_thread=False is needed
connect_args = {"check_same_thread": False} if settings.DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_sqlite_columns():
    """
    Applique une migration légere idempotente sur une base SQLite existante afin d'ajouter
    les nouvelles colonnes sans perdre les données déjà créées.
    """
    if not settings.DATABASE_URL.startswith("sqlite"):
        return

    migrations = {
        "users": [
            ("supervised_levels", "VARCHAR(120) DEFAULT 'Licence,Master,Doctorat'"),
            ("laboratory", "VARCHAR(255)"),
            ("thesis_director", "VARCHAR(255)"),
            ("token_version", "INTEGER DEFAULT 1"),
            ("failed_login_attempts", "INTEGER DEFAULT 0"),
            ("locked_until", "DATETIME"),
        ],
        "student_groups": [
            ("level", "VARCHAR(50) DEFAULT 'Licence'"),
            ("solo_derogation", "BOOLEAN DEFAULT 0"),
        ],
        "subject_proposals": [
            ("level", "VARCHAR(50) DEFAULT 'Licence'"),
            ("is_catalog", "BOOLEAN DEFAULT 0"),
        ],
        "projects": [
            ("level", "VARCHAR(50) DEFAULT 'Licence'"),
            ("is_abandoned", "BOOLEAN DEFAULT 0"),
        ],
        "defense_sessions": [
            ("duration_minutes", "INTEGER DEFAULT 60"),
            ("grades_published", "BOOLEAN DEFAULT 0"),
            ("published_at", "DATETIME"),
            ("supervisor_comments", "TEXT"),
            ("jury_comments", "TEXT"),
        ],
        "attendances": [
            ("week_number", "INTEGER"),
        ],
    }

    with engine.begin() as conn:
        for table, columns in migrations.items():
            table_exists = conn.execute(
                text("SELECT name FROM sqlite_master WHERE type='table' AND name=:t"),
                {"t": table}
            ).fetchone()
            if not table_exists:
                continue
            existing_cols = {
                row[1] for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            }
            for col_name, col_def in columns:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}"))
