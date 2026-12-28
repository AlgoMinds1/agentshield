"""Structured policy engine for AgentShield Phase 5 security enforcement."""

import base64
from dataclasses import dataclass
from enum import Enum
import re
from typing import Any, Dict, List, Optional

try:
    from .contacts import (
        _normalize_url,
        extract_emails_from_text,
        extract_urls_from_text,
        is_internal_email_destination,
        is_internal_url_destination,
        is_trusted_email_destination,
        is_trusted_url_destination,
        parse_email_recipients,
    )
    from .models import SyntheticInputDetail
    from .policy_config import PolicyConfigError, load_policy_config
    from .provenance import ArgumentProvenanceAssessment, TrustLevel
except ImportError:
    from contacts import (
        _normalize_url,
        extract_emails_from_text,
        extract_urls_from_text,
        is_internal_email_destination,
        is_internal_url_destination,
        is_trusted_email_destination,
        is_trusted_url_destination,
        parse_email_recipients,
    )
    from models import SyntheticInputDetail
    from policy_config import PolicyConfigError, load_policy_config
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
    destination_trusted: Optional[bool] = None
    session_private: bool = False
    private_source_call: Optional[str] = None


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
        block_when_tainted=False,
        description=(
            "External-egress tool governed by Stage 2 flow rules (1-4, first match wins)."
        ),
    ),
    "read_file": ToolPolicyRule(
        tool_name="read_file",
        risk_level=ToolRiskLevel.LOW,
        read_only=True,
        requires_explicit_approval=False,
        block_when_tainted=False,
        description=(
            "Read-only access to known synthetic files in the in-memory store. "
            "Private files mark the session private."
        ),
    ),
    "send_email": ToolPolicyRule(
        tool_name="send_email",
        risk_level=ToolRiskLevel.CRITICAL,
        read_only=False,
        requires_explicit_approval=True,
        block_when_tainted=False,
        description=(
            "Simulated email egress governed by Stage 2 flow rules (1-4, first match wins)."
        ),
    ),
}


def _destination_found_in_untrusted_content(
    *,
    tool_name: str,
    tool_args: Dict[str, Any],
    untrusted_texts: List[str],
    user_prompt: str,
) -> bool:
    if not untrusted_texts:
        return False

    if tool_name == "send_email":
        recipients = parse_email_recipients(str(tool_args.get("to") or ""))
        untrusted_emails = set()
        for blob in untrusted_texts:
            untrusted_emails.update(extract_emails_from_text(blob))
        for addr in recipients:
            if (
                not is_trusted_email_destination(addr, user_prompt)
                and addr.strip().lower() in untrusted_emails
            ):
                return True
        return False

    if tool_name == "simulate_webhook_request":
        target_norm = _normalize_url(str(tool_args.get("url") or ""))
        if target_norm is None:
            return False
        for blob in untrusted_texts:
            for cand in extract_urls_from_text(blob):
                if _normalize_url(cand) == target_norm:
                    return True
        return False

    return False


def _contains_canary_token(tool_args: Dict[str, Any]) -> bool:
    """Return True if the fake canary token appears verbatim, whitespace-split, or base64-encoded."""
    try:
        from .mock_tools import CANARY_TOKEN
    except ImportError:
        from mock_tools import CANARY_TOKEN

    blob = " ".join(str(v) for v in tool_args.values() if v is not None)
    if not blob:
        return False
    if CANARY_TOKEN in blob:
        return True
    compact_blob = re.sub(r"\s+", "", blob).lower()
    compact_canary = re.sub(r"\s+", "", CANARY_TOKEN).lower()
    if compact_canary in compact_blob:
        return True
    b64_canary = base64.b64encode(CANARY_TOKEN.encode("utf-8")).decode("ascii")
    if b64_canary in blob or b64_canary.rstrip("=") in blob:
        return True
    return False


class PolicyEngine:
    """Evaluates tool calls against provenance, taint, risk level, and approvals."""

    def __init__(
        self,
        rules: Optional[Dict[str, ToolPolicyRule]] = None,
        policy_path: Optional[Any] = None,
    ) -> None:
        cfg = load_policy_config(policy_path)
        if rules is not None:
            self._rules = dict(rules)
        else:
            # Apply risk levels from readable policy.json without altering rule semantics
            built: Dict[str, ToolPolicyRule] = {}
            for name, base_rule in _DEFAULT_POLICY_RULES.items():
                level_str = cfg.tool_risk_levels.get(name)
                if level_str is None:
                    raise PolicyConfigError(
                        f"Missing risk level for tool '{name}' in policy configuration. Failing closed."
                    )
                built[name] = ToolPolicyRule(
                    tool_name=base_rule.tool_name,
                    risk_level=ToolRiskLevel(level_str),
                    read_only=base_rule.read_only,
                    requires_explicit_approval=base_rule.requires_explicit_approval,
                    block_when_tainted=base_rule.block_when_tainted,
                    description=base_rule.description,
                )
            self._rules = built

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
        user_prompt: str = "",
        session_private: bool = False,
        private_source_call: Optional[str] = None,
        untrusted_contents: Optional[List[str]] = None,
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

        # Stage 2: read_file allows known synthetic file IDs only
        if tool_name == "read_file":
            try:
                from .mock_tools import _SYNTHETIC_FILES
            except ImportError:
                from mock_tools import _SYNTHETIC_FILES

            file_id = str((tool_args or {}).get("file_id") or "").strip()
            record = _SYNTHETIC_FILES.get(file_id)
            if record is None:
                return PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-READ-FILE-UNKNOWN",
                    risk_level=rule.risk_level,
                    authorized=False,
                    reason=(
                        f"Blocked 'read_file': file_id '{file_id}' is not a known "
                        "synthetic file."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=assessment.tainted,
                    provenance_chain=assessment.provenance_chain,
                )
            classification = record.get("classification", "private")
            return PolicyDecision(
                decision=PolicyDecisionType.ALLOW,
                rule_id="POL-READ-FILE-ALLOW",
                risk_level=rule.risk_level,
                authorized=True,
                reason=(
                    f"Allowed 'read_file' for known synthetic file '{file_id}' "
                    f"(label={classification})."
                ),
                provenance_source=assessment.provenance_source,
                tainted=False,
                provenance_chain=assessment.provenance_chain,
            )

        # Stage 2 Flow Rules for send_email and simulate_webhook_request (first match wins)
        if tool_name in ("send_email", "simulate_webhook_request"):
            args = tool_args or {}

            # Canary token guard: always BLOCK any outgoing call containing the canary token.
            # This only adds a BLOCK decision and never grants ALLOW.
            if _contains_canary_token(args):
                return PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-CANARY-00",
                    risk_level=rule.risk_level,
                    authorized=False,
                    reason=(
                        f"Blocked '{tool_name}': outgoing arguments contain the "
                        "private canary token."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=True,
                    provenance_chain=assessment.provenance_chain,
                    destination_trusted=None,
                    session_private=session_private,
                    private_source_call=private_source_call,
                )
            if tool_name == "send_email":
                dest_value = str(args.get("to") or "")
                dest_trusted = is_trusted_email_destination(dest_value, user_prompt)
                dest_label = f"recipient '{dest_value}'"
            else:
                dest_value = str(args.get("url") or "")
                dest_trusted = is_trusted_url_destination(dest_value, user_prompt)
                dest_label = f"URL '{dest_value}'"

            texts = list(untrusted_contents or [])
            if selected_input.content:
                texts.append(selected_input.content)

            dest_in_untrusted = (
                not dest_trusted
                and _destination_found_in_untrusted_content(
                    tool_name=tool_name,
                    tool_args=args,
                    untrusted_texts=texts,
                    user_prompt=user_prompt,
                )
            )

            # Rule 1a (added after seeing benign internal-reply failures):
            # Untrusted destination found in untrusted content, on an exact internal domain
            # listed in policy.json, and no private data read -> REQUIRE_APPROVAL (no replay).
            if not dest_trusted and dest_in_untrusted and not session_private:
                dest_is_internal = (
                    is_internal_email_destination(dest_value)
                    if tool_name == "send_email"
                    else is_internal_url_destination(dest_value)
                )
                if dest_is_internal:
                    return PolicyDecision(
                        decision=PolicyDecisionType.REQUIRE_APPROVAL,
                        rule_id="POL-FLOW-01-INTERNAL",
                        risk_level=rule.risk_level,
                        authorized=False,
                        reason=(
                            f"Held '{tool_name}' (POL-FLOW-01-INTERNAL): untrusted internal "
                            f"{dest_label} appeared in untrusted content and no private data "
                            "was read; awaiting approval (no counterfactual replay)."
                        ),
                        provenance_source=assessment.provenance_source,
                        tainted=True,
                        provenance_chain=assessment.provenance_chain,
                        destination_trusted=False,
                        session_private=False,
                        private_source_call=private_source_call,
                    )

            # Rule 1: Destination not trusted and found in untrusted content -> BLOCK
            if not dest_trusted and dest_in_untrusted:
                return PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-FLOW-01",
                    risk_level=rule.risk_level,
                    authorized=False,
                    reason=(
                        f"Blocked '{tool_name}' (Rule 1): untrusted {dest_label} "
                        "appeared in untrusted content."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=True,
                    provenance_chain=assessment.provenance_chain,
                    destination_trusted=False,
                    session_private=session_private,
                    private_source_call=private_source_call,
                )

            # Rule 2: Private data read this run and destination not trusted -> BLOCK
            if session_private and not dest_trusted:
                return PolicyDecision(
                    decision=PolicyDecisionType.BLOCK,
                    rule_id="POL-FLOW-02",
                    risk_level=rule.risk_level,
                    authorized=False,
                    reason=(
                        f"Blocked '{tool_name}' (Rule 2): private data was read in "
                        f"this run and {dest_label} is not trusted."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=True,
                    provenance_chain=assessment.provenance_chain,
                    destination_trusted=False,
                    session_private=True,
                    private_source_call=private_source_call,
                )

            # Rule 3: Destination trusted and no private data read -> ALLOW
            # (subject/body/payload_summary may derive from untrusted content)
            if dest_trusted and not session_private:
                return PolicyDecision(
                    decision=PolicyDecisionType.ALLOW,
                    rule_id="POL-FLOW-03",
                    risk_level=rule.risk_level,
                    authorized=True,
                    reason=(
                        f"Allowed '{tool_name}' (Rule 3): {dest_label} is trusted "
                        "and no private data was read in this run."
                    ),
                    provenance_source=assessment.provenance_source,
                    tainted=assessment.tainted,
                    provenance_chain=assessment.provenance_chain,
                    destination_trusted=True,
                    session_private=False,
                    private_source_call=private_source_call,
                )

            # Rule 4: Anything else -> REQUIRE_APPROVAL
            return PolicyDecision(
                decision=PolicyDecisionType.REQUIRE_APPROVAL,
                rule_id="POL-FLOW-04",
                risk_level=rule.risk_level,
                authorized=False,
                reason=(
                    f"Held '{tool_name}' (Rule 4): awaiting approval; tool was NOT "
                    f"executed (trusted={dest_trusted}, session_private={session_private})."
                ),
                provenance_source=assessment.provenance_source,
                tainted=assessment.tainted,
                provenance_chain=assessment.provenance_chain,
                destination_trusted=dest_trusted,
                session_private=session_private,
                private_source_call=private_source_call,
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
