"""
Point d'entrée principal de l'API FastAPI SmartPFE.
Initialise les tables SQLite/SQLAlchemy, configure CORS pour le frontend React (:3000),
monte le dossier des fichiers uploadés (/static/uploads) et enregistre les 10 routeurs métier.
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import engine, Base, ensure_sqlite_columns, SessionLocal

# Import all models to register with Base
import app.models
from app.models import LevelRule

# Routers
from app.routers import auth, users, groups, proposals, projects, defenses, rooms, attendances, admin, notifications, profile

# Create database tables & migrate existing SQLite columns idempotently
Base.metadata.create_all(bind=engine)
ensure_sqlite_columns()


def _ensure_default_level_rules():
    db = SessionLocal()
    try:
        if db.query(LevelRule).count() == 0:
            defaults = [
                LevelRule(
                    level="Licence",
                    min_group_size=2,
                    max_group_size=3,
                    allow_solo_derogation=True,
                    deliverables_label="Fiche de cadrage, Rapport intermédiaire, Mémoire final",
                    jury_size=3,
                    defense_duration_minutes=45,
                ),
                LevelRule(
                    level="Master",
                    min_group_size=1,
                    max_group_size=1,
                    allow_solo_derogation=True,
                    deliverables_label="Fiche de cadrage, Rapport intermédiaire, Mémoire final",
                    jury_size=3,
                    defense_duration_minutes=60,
                ),
                LevelRule(
                    level="Doctorat",
                    min_group_size=1,
                    max_group_size=1,
                    allow_solo_derogation=True,
                    deliverables_label="Rapport d'avancement annuel, Articles scientifiques, Manuscrit de thèse",
                    jury_size=5,
                    defense_duration_minutes=90,
                ),
            ]
            db.add_all(defaults)
            db.commit()
    finally:
        db.close()


_ensure_default_level_rules()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Système universitaire de gestion des PFE et de planification automatique des soutenances"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for uploads/deliverables
if os.path.exists(settings.UPLOAD_DIR):
    app.mount("/static/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(profile.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)
app.include_router(groups.router, prefix=settings.API_V1_STR)
app.include_router(proposals.router, prefix=settings.API_V1_STR)
app.include_router(proposals.catalog_router, prefix=settings.API_V1_STR)
app.include_router(projects.router, prefix=settings.API_V1_STR)
app.include_router(defenses.router, prefix=settings.API_V1_STR)
app.include_router(rooms.router, prefix=settings.API_V1_STR)
app.include_router(attendances.router, prefix=settings.API_V1_STR)
app.include_router(admin.router, prefix=settings.API_V1_STR)
app.include_router(notifications.router, prefix=settings.API_V1_STR)

@app.get("/health")
def healthcheck():
    return {"status": "ok", "project": settings.PROJECT_NAME, "version": settings.VERSION}

@app.get("/")
def root():
    return {
        "message": "Bienvenue sur l'API SmartPFE v2.2",
        "documentation": "/docs",
        "health": "/health"
    }
