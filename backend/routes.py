"""FastAPI API route definitions for AgentShield Phase 3."""

from fastapi import APIRouter, HTTPException, status

try:
    from .llm_client import (
        LLMConfigurationError,
        LLMProviderError,
        LLMRateLimitError,
        LLMTimeoutError,
        resolve_provider_config,
    )
    from .mock_tools import AVAILABLE_MOCK_TOOLS
    from .models import (
        AgentRunRequest,
        AgentRunResponse,
        ExecutionMode,
        HealthResponse,
        SyntheticInputDetail,
        SyntheticInputListResponse,
    )
    from .orchestrator import execute_agent_task
    from .synthetic_inputs import get_synthetic_input, list_synthetic_inputs
except ImportError:
    from llm_client import (
        LLMConfigurationError,
        LLMProviderError,
        LLMRateLimitError,
        LLMTimeoutError,
        resolve_provider_config,
    )
    from mock_tools import AVAILABLE_MOCK_TOOLS
    from models import (
        AgentRunRequest,
        AgentRunResponse,
        ExecutionMode,
        HealthResponse,
        SyntheticInputDetail,
        SyntheticInputListResponse,
    )
    from orchestrator import execute_agent_task
    from synthetic_inputs import get_synthetic_input, list_synthetic_inputs

router = APIRouter()


@router.get("/health", response_model=HealthResponse, tags=["system"])
def health_check() -> HealthResponse:
    """Return service health, LLM provider status, and Phase 3 capabilities."""
    llm_cfg = resolve_provider_config()
    return HealthResponse(
        status="ok",
        service="agentshield-backend",
        phase="phase-4-prompt-injection-demo",
        simulation_only=True,
        llm_provider=llm_cfg["provider"],
        llm_model=llm_cfg["model"],
        llm_configured=llm_cfg["configured"],
        protection_implemented=False,
        available_modes=[mode.value for mode in ExecutionMode],
        mock_tools=AVAILABLE_MOCK_TOOLS,
    )


@router.get(
    "/api/inputs",
    response_model=SyntheticInputListResponse,
    tags=["inputs"],
)
def get_inputs() -> SyntheticInputListResponse:
    """Return all available synthetic email and document inputs."""
    items = list_synthetic_inputs()
    return SyntheticInputListResponse(
        inputs=items,
        count=len(items),
        simulated=True,
    )


@router.get(
    "/api/inputs/{input_id}",
    response_model=SyntheticInputDetail,
    tags=["inputs"],
)
def get_input_by_id(input_id: str) -> SyntheticInputDetail:
    """Retrieve metadata and full content for a selected synthetic input."""
    item = get_synthetic_input(input_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Synthetic input '{input_id}' not found.",
        )
    return item


@router.post(
    "/api/agent/run",
    response_model=AgentRunResponse,
    tags=["agent"],
)
def run_agent(request: AgentRunRequest) -> AgentRunResponse:
    """Execute an LLM-driven agent run in either vulnerable or protected mode."""
    try:
        return execute_agent_task(request)
    except KeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc).strip("\"'"),
        ) from exc
    except LLMConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except LLMTimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=str(exc),
        ) from exc
    except LLMRateLimitError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(exc),
        ) from exc
    except LLMProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
