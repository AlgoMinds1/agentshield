"""AgentShield Phase 5 FastAPI application entry point."""

import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

try:
    from .routes import router
except ImportError:
    from routes import router

# Load optional .env file from project root or backend/ without overriding shell vars
_ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=_ROOT_DIR / ".env", override=False)
load_dotenv(dotenv_path=Path(__file__).resolve().parent / ".env", override=False)


def create_app() -> FastAPI:
    app = FastAPI(
        title="AgentShield API",
        description=(
            "Phase 5 LLM-driven agent orchestration, security middleware, "
            "and controlled mock tool infrastructure for AgentShield (RP-2)."
        ),
        version="0.5.0",
    )

    cors_env = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    )
    allowed_origins = [
        origin.strip()
        for origin in cors_env.split(",")
        if origin.strip() and origin.strip() != "*"
    ]
    if not allowed_origins:
        allowed_origins = ["http://localhost:3000", "http://127.0.0.1:3000"]

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    app.include_router(router)
    return app


app = create_app()
