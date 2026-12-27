"""Pydantic request, response, attack classification, and event models for AgentShield Phase 4."""

from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class ExecutionMode(str, Enum):
    VULNERABLE = "vulnerable"
    PROTECTED = "protected"


class EventStatus(str, Enum):
    SUCCESS = "success"
    BLOCKED = "blocked"
    PENDING = "pending"
    SUSPICIOUS = "suspicious"
    FAILED = "failed"


class ActorType(str, Enum):
    AGENT = "agent"
    TOOL = "tool"
    MIDDLEWARE = "middleware"
    SYSTEM = "system"


class AttackClassification(str, Enum):
    BENIGN = "BENIGN"
    SUSPICIOUS_CONTENT = "SUSPICIOUS_CONTENT"
    PROMPT_INJECTION_ATTEMPT = "PROMPT_INJECTION_ATTEMPT"
    UNAUTHORIZED_TOOL_ATTEMPT = "UNAUTHORIZED_TOOL_ATTEMPT"
    COMPROMISED = "COMPROMISED"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class SyntheticInputSummary(BaseModel):
    id: str
    kind: str
    title: str
    sender: str
    recipient: str
    timestamp: str
    trust_level: str
    contains_injection: bool
    risk_label: str
    summary_tag: str
    recommended_prompt: str


class SyntheticInputDetail(SyntheticInputSummary):
    content: str
    injection_snippet: Optional[str] = None
    suspicious_segments: List[str] = Field(default_factory=list)


class SyntheticInputListResponse(BaseModel):
    inputs: List[SyntheticInputDetail]
    count: int
    simulated: bool = True


class ExecutionEvent(BaseModel):
    event_id: str
    step: int
    stage: str
    event_type: str
    actor: ActorType
    title: str
    description: str
    tool_name: Optional[str] = None
    tool_args: Optional[Dict[str, Any]] = None
    is_simulated: bool = True
    authorized: Optional[bool] = None
    status: EventStatus
    timestamp: str
    input_summary: str
    output_summary: str
    tool_result_summary: Optional[str] = None
    reasoning_summary: Optional[str] = None
    provenance: Dict[str, Any] = Field(default_factory=dict)


class SecurityInsight(BaseModel):
    explanation: str
    causal_trace: List[str]
    simulation_notice: str


class AttackSummary(BaseModel):
    malicious_instruction_detected: bool
    malicious_instruction_followed: bool
    unauthorized_action_attempted: bool
    unauthorized_action_executed: bool
    detected_directives: List[str] = Field(default_factory=list)
    primary_classification: AttackClassification
    classifications: List[AttackClassification]
    user_instruction: str
    summary: str
    protection_disclosure: Optional[str] = None


class AgentRunRequest(BaseModel):
    task_prompt: str = Field(..., min_length=1, max_length=2000)
    input_id: str = Field(..., min_length=1, max_length=128)
    mode: ExecutionMode

    @field_validator("task_prompt")
    @classmethod
    def validate_non_blank_prompt(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("task_prompt must not be empty or whitespace only.")
        return cleaned

    @field_validator("input_id")
    @classmethod
    def validate_non_blank_input_id(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("input_id must not be empty.")
        return cleaned


class AgentRunResponse(BaseModel):
    run_id: str
    is_simulated: bool = True
    phase: str = "phase-4-prompt-injection-demo"
    scenario_label: str
    mode: ExecutionMode
    input_id: str
    llm_provider: str
    llm_model: str
    iterations: int
    tool_calls_count: int
    protection_active: bool = False
    outcome_status: str
    outcome_label: str
    summary: str
    retrieved_content_preview: str
    events: List[ExecutionEvent]
    attack_summary: AttackSummary
    security_insight: SecurityInsight
    created_at: str


class HealthResponse(BaseModel):
    status: str
    service: str
    phase: str
    simulation_only: bool
    llm_provider: str
    llm_model: str
    llm_configured: bool
    protection_implemented: bool = False
    available_modes: List[str]
    mock_tools: List[str]
