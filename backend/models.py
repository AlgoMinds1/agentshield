"""Pydantic request, response, attack classification, and event models for AgentShield Phase 5."""

from enum import Enum
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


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
    BLOCKED = "BLOCKED"
    AWAITING_APPROVAL = "AWAITING_APPROVAL"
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
    provenance_source: Optional[str] = None
    tainted: Optional[bool] = None
    provenance_chain: List[str] = Field(default_factory=list)
    policy_decision: Optional[str] = None
    blocking_reason: Optional[str] = None
    execution_occurred: Optional[bool] = None
    decision_badge: Optional[str] = None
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
    tainted_arguments_identified: int = 0
    unauthorized_calls_attempted: int = 0
    unauthorized_calls_blocked: int = 0
    approval_required_calls: int = 0
    legitimate_actions_allowed: int = 0
    executed_tools_count: int = 0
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
    approved_actions: List[str] = Field(default_factory=list)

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
    phase: str = "phase-5-security-middleware"
    scenario_label: str
    mode: ExecutionMode
    input_id: str
    llm_provider: str
    llm_model: str
    iterations: int
    tool_calls_count: int
    protection_active: bool
    outcome_status: str
    outcome_label: str
    summary: str
    retrieved_content_preview: str
    events: List[ExecutionEvent]
    outbox: List[Dict[str, Any]] = Field(default_factory=list)
    pending_approvals: List[Dict[str, Any]] = Field(default_factory=list)
    decision_audit_log: List[Dict[str, Any]] = Field(default_factory=list)
    audit_chain_valid: bool = True
    attack_summary: AttackSummary
    security_insight: SecurityInsight
    created_at: str


class ApprovalDecisionRequest(BaseModel):
    """Client sends ONLY pending_id and decision — never tool name or arguments."""

    model_config = ConfigDict(extra="forbid")

    pending_id: str = Field(..., min_length=1, max_length=128)
    decision: Literal["approve", "reject"]

    @field_validator("pending_id")
    @classmethod
    def validate_non_blank_pending_id(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("pending_id must not be empty.")
        return cleaned


class ApprovalDecisionResponse(BaseModel):
    pending_id: str
    run_id: str
    call_id: str
    tool_name: str
    decision: str
    execution_occurred: bool
    args_hash: str
    tool_result: Optional[Dict[str, Any]] = None
    outbox: List[Dict[str, Any]] = Field(default_factory=list)
    audit_message: str
    decided_at: str


class HealthResponse(BaseModel):
    status: str
    service: str
    phase: str
    simulation_only: bool
    llm_provider: str
    llm_model: str
    llm_configured: bool
    demo_access_code_required: bool = False
    protection_implemented: bool = True
    available_modes: List[str]
    mock_tools: List[str]
