"""AgentShield Phase 2 FastAPI application entry point."""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

try:
    from .routes import router
except ImportError:
    from routes import router


def create_app() -> FastAPI:
    app = FastAPI(
        title="AgentShield API",
        description=(
            "Phase 2 simulated agent orchestration and mock tool infrastructure "
            "for AgentShield (RP-2)."
        ),
        version="0.2.0",
    )

    cors_env = os.getenv(
        "AGENTSHIELD_CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    )
    allowed_origins = [
        origin.strip() for origin in cors_env.split(",") if origin.strip()
    ]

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
