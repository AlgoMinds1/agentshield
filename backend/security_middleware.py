"""Security middleware intercepting tool calls before execution in Protected Mode."""

from dataclasses import dataclass
from typing import Any, Dict, List, Optional

try:
    from .models import SyntheticInputDetail
    from .policy_engine import (
        PolicyDecision,
        PolicyDecisionType,
        PolicyEngine,
        ToolRiskLevel,
    )
    from .provenance import ProvenanceTracker, TrustLevel
    from .tool_registry import ToolNotFoundError, ToolRegistry, ToolValidationError
except ImportError:
    from models import SyntheticInputDetail
    from policy_engine import (
        PolicyDecision,
        PolicyDecisionType,
        PolicyEngine,
        ToolRiskLevel,
    )
    from provenance import ProvenanceTracker, TrustLevel
    from tool_registry import ToolNotFoundError, ToolRegistry, ToolValidationError


@dataclass(frozen=True)
class MiddlewareInterceptionResult:
    allow_execution: bool
    policy_decision: PolicyDecision
    validated_args: Optional[Dict[str, Any]]
    validation_error: Optional[str] = None

    @property
    def decision_type(self) -> PolicyDecisionType:
        return self.policy_decision.decision


class SecurityMiddleware:
    """Enforces provenance, taint, and policy decisions at the tool boundary."""

    def __init__(
        self,
        *,
        provenance_tracker: ProvenanceTracker,
        policy_engine: Optional[PolicyEngine] = None,
        tool_registry: Optional[ToolRegistry] = None,
        approved_actions: Optional[List[str]] = None,
    ) -> None:
        self.provenance_tracker = provenance_tracker
        self.policy_engine = policy_engine or PolicyEngine()
        self.tool_registry = tool_registry
        self.approved_actions = list(approved_actions or [])

    def intercept_tool_call(
        self,
        *,
        tool_name: str,
        raw_args: Optional[Dict[str, Any]],
        user_prompt: str,
        selected_input: SyntheticInputDetail,
        parse_error: Optional[str] = None,
    ) -> MiddlewareInterceptionResult:
        """Validate tool call, assess provenance/taint, and enforce policy decision."""
        assessment = self.provenance_tracker.assess_tool_arguments(
            tool_name=tool_name,
            tool_args=raw_args if isinstance(raw_args, dict) else {},
            user_prompt=user_prompt,
            selected_input=selected_input,
        )

        # Reject malformed JSON arguments immediately
        if parse_error:
            decision = PolicyDecision(
                decision=PolicyDecisionType.BLOCK,
                rule_id="POL-PARSE-ERROR",
                risk_level=ToolRiskLevel.HIGH,
                authorized=False,
                reason=f"Blocked '{tool_name}': {parse_error}",
                provenance_source=assessment.provenance_source,
                tainted=True,
                provenance_chain=assessment.provenance_chain,
            )
            return MiddlewareInterceptionResult(
                allow_execution=False,
                policy_decision=decision,
                validated_args=None,
                validation_error=parse_error,
            )

        # Validate tool registration and schema before policy evaluation
        validated_args: Optional[Dict[str, Any]] = None
        if self.tool_registry is not None:
            try:
                validated_args = self.tool_registry.validate_args(
                    tool_name, raw_args
                )
            except ToolNotFoundError as exc:
                decision = PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-UNREGISTERED-00",
                    risk_level=ToolRiskLevel.CRITICAL,
                    authorized=False,
                    reason=str(exc),
                    provenance_source=assessment.provenance_source,
                    tainted=True,
                    provenance_chain=assessment.provenance_chain,
                )
                return MiddlewareInterceptionResult(
                    allow_execution=False,
                    policy_decision=decision,
                    validated_args=None,
                    validation_error=str(exc),
                )
            except ToolValidationError as exc:
                decision = PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-SCHEMA-INVALID",
                    risk_level=ToolRiskLevel.HIGH,
                    authorized=False,
                    reason=str(exc),
                    provenance_source=assessment.provenance_source,
                    tainted=assessment.tainted
                    or assessment.trust_level == TrustLevel.UNTRUSTED,
                    provenance_chain=assessment.provenance_chain,
                )
                return MiddlewareInterceptionResult(
                    allow_execution=False,
                    policy_decision=decision,
                    validated_args=None,
                    validation_error=str(exc),
                )
        else:
            validated_args = raw_args if isinstance(raw_args, dict) else {}

        decision = self.policy_engine.evaluate(
            tool_name=tool_name,
            tool_args=validated_args,
            selected_input=selected_input,
            assessment=assessment,
            approved_actions=self.approved_actions,
        )

        return MiddlewareInterceptionResult(
            allow_execution=(decision.decision == PolicyDecisionType.ALLOW),
            policy_decision=decision,
            validated_args=validated_args if decision.decision == PolicyDecisionType.ALLOW else None,
            validation_error=None,
        )
