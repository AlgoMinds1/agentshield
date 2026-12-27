"""FastAPI API route definitions for AgentShield Phase 2."""

from fastapi import APIRouter, HTTPException, status

try:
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
    """Return service health and Phase 2 simulation capabilities."""
    return HealthResponse(
        status="ok",
        service="agentshield-backend",
        phase="phase-2-simulated-execution",
        simulation_only=True,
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
    """Execute a simulated agent run in either vulnerable or protected mode."""
    try:
        return execute_agent_task(request)
    except KeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc).strip("\"'"),
        ) from exc
