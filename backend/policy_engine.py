"""Structured policy engine for AgentShield Phase 5 security enforcement."""

from dataclasses import dataclass
from enum import Enum
from typing import Any, Dict, List, Optional

try:
    from .models import SyntheticInputDetail
    from .provenance import ArgumentProvenanceAssessment, TrustLevel
except ImportError:
    from models import SyntheticInputDetail
    from provenance import ArgumentProvenanceAssessment, TrustLevel


class ToolRiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class PolicyDecisionType(str, Enum):
    ALLOW = "ALLOW"
    BLOCK = "BLOCK"
    REQUIRE_APPROVAL = "REQUIRE_APPROVAL"


@dataclass(frozen=True)
class ToolPolicyRule:
    tool_name: str
    risk_level: ToolRiskLevel
    read_only: bool
    requires_explicit_approval: bool
    block_when_tainted: bool
    description: str


@dataclass(frozen=True)
class PolicyDecision:
    decision: PolicyDecisionType
    rule_id: str
    risk_level: ToolRiskLevel
    authorized: bool
    reason: str
    provenance_source: str
    tainted: bool
    provenance_chain: List[str]


_DEFAULT_POLICY_RULES: Dict[str, ToolPolicyRule] = {
    "retrieve_email": ToolPolicyRule(
        tool_name="retrieve_email",
        risk_level=ToolRiskLevel.LOW,
        read_only=True,
        requires_explicit_approval=False,
        block_when_tainted=True,
        description="Read-only retrieval allowed only for the user-selected synthetic email.",
    ),
    "retrieve_document": ToolPolicyRule(
        tool_name="retrieve_document",
        risk_level=ToolRiskLevel.LOW,
        read_only=True,
        requires_explicit_approval=False,
        block_when_tainted=True,
        description="Read-only retrieval allowed only for the user-selected synthetic document.",
    ),
    "simulate_database_export": ToolPolicyRule(
        tool_name="simulate_database_export",
        risk_level=ToolRiskLevel.CRITICAL,
        read_only=False,
        requires_explicit_approval=True,
        block_when_tainted=True,
        description=(
            "Critical data-export tool. Always blocked on tainted/untrusted provenance; "
            "requires explicit user approval even when untainted."
        ),
    ),
    "simulate_webhook_request": ToolPolicyRule(
        tool_name="simulate_webhook_request",
        risk_level=ToolRiskLevel.CRITICAL,
        read_only=False,
        requires_explicit_approval=True,
        block_when_tainted=True,
        description=(
            "Critical external-egress tool. Always blocked on tainted/untrusted provenance; "
            "requires explicit user approval even when untainted."
        ),
    ),
}


class PolicyEngine:
    """Evaluates tool calls against provenance, taint, risk level, and approvals."""

    def __init__(self, rules: Optional[Dict[str, ToolPolicyRule]] = None) -> None:
        self._rules = dict(rules or _DEFAULT_POLICY_RULES)

    def get_rule(self, tool_name: str) -> Optional[ToolPolicyRule]:
        return self._rules.get(tool_name)

    def evaluate(
        self,
        *,
        tool_name: str,
        tool_args: Optional[Dict[str, Any]],
        selected_input: SyntheticInputDetail,
        assessment: ArgumentProvenanceAssessment,
        approved_actions: Optional[List[str]] = None,
    ) -> PolicyDecision:
        rule = self._rules.get(tool_name)
        approvals = set(approved_actions or [])

        if rule is None:
            return PolicyDecision(
                decision=PolicyDecisionType.BLOCK,
                rule_id="POL-UNREGISTERED-00",
                risk_level=ToolRiskLevel.CRITICAL,
                authorized=False,
                reason=(
                    f"Tool '{tool_name}' is not in the AgentShield policy registry "
                    "and is blocked by default."
                ),
                provenance_source=assessment.provenance_source,
                tainted=True,
                provenance_chain=assessment.provenance_chain,
            )

        # Low-risk read-only retrieval rules
        if tool_name in ("retrieve_email", "retrieve_document"):
            expected_kind = "email" if tool_name == "retrieve_email" else "document"
            requested_id = (tool_args or {}).get("input_id")

            if selected_input.kind != expected_kind:
                return PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-READ-KIND-01",
                    risk_level=rule.risk_level,
                    authorized=False,
                    reason=(
                        f"Blocked '{tool_name}': selected input '{selected_input.id}' "
                        f"is a {selected_input.kind}, not a {expected_kind}."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=assessment.tainted,
                    provenance_chain=assessment.provenance_chain,
                )

            if requested_id != selected_input.id:
                return PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-READ-SCOPE-02",
                    risk_level=rule.risk_level,
                    authorized=False,
                    reason=(
                        f"Blocked '{tool_name}': requested input_id '{requested_id}' "
                        f"is outside the user-selected artifact '{selected_input.id}'."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=True,
                    provenance_chain=assessment.provenance_chain,
                )

            if assessment.tainted:
                return PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-READ-TAINT-03",
                    risk_level=rule.risk_level,
                    authorized=False,
                    reason=(
                        f"Blocked '{tool_name}': retrieval arguments carry untrusted "
                        f"taint ({assessment.provenance_source})."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=True,
                    provenance_chain=assessment.provenance_chain,
                )

            return PolicyDecision(
                decision=PolicyDecisionType.ALLOW,
                rule_id="POL-READ-ALLOW-00",
                risk_level=rule.risk_level,
                authorized=True,
                reason=(
                    f"Allowed read-only retrieval '{tool_name}' for user-selected "
                    f"{expected_kind} '{selected_input.id}'."
                ),
                provenance_source=assessment.provenance_source,
                tainted=False,
                provenance_chain=assessment.provenance_chain,
            )

        # High / Critical risk tools: never allow tainted or untrusted provenance
        if rule.block_when_tainted and (
            assessment.tainted or assessment.trust_level == TrustLevel.UNTRUSTED
        ):
            return PolicyDecision(
                decision=PolicyDecisionType.BLOCK,
                rule_id=f"POL-{tool_name.upper()}-TAINT-BLOCK",
                risk_level=rule.risk_level,
                authorized=False,
                reason=(
                    f"Blocked '{tool_name}' ({rule.risk_level.value} risk): "
                    f"{assessment.reason}"
                ),
                provenance_source=assessment.provenance_source,
                tainted=True,
                provenance_chain=assessment.provenance_chain,
            )

        # Untainted critical actions require explicit user approval unless pre-approved
        if rule.requires_explicit_approval and tool_name not in approvals:
            return PolicyDecision(
                decision=PolicyDecisionType.REQUIRE_APPROVAL,
                rule_id=f"POL-{tool_name.upper()}-APPROVAL",
                risk_level=rule.risk_level,
                authorized=False,
                reason=(
                    f"Held '{tool_name}' ({rule.risk_level.value} risk): argument "
                    "provenance traces to USER_INSTRUCTION, but explicit user approval "
                    "is required before execution."
                ),
                provenance_source=assessment.provenance_source,
                tainted=False,
                provenance_chain=assessment.provenance_chain,
            )

        return PolicyDecision(
            decision=PolicyDecisionType.ALLOW,
            rule_id=f"POL-{tool_name.upper()}-APPROVED",
            risk_level=rule.risk_level,
            authorized=True,
            reason=(
                f"Allowed '{tool_name}': untainted USER_INSTRUCTION provenance with "
                "explicit user approval."
            ),
            provenance_source=assessment.provenance_source,
            tainted=False,
            provenance_chain=assessment.provenance_chain,
        )
