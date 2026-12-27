"""In-memory, single-use, hash-bound human approval store (fail-closed on restart)."""

from dataclasses import dataclass, field
from datetime import datetime, timezone
import hashlib
import json
import threading
import time
from typing import Any, Callable, Dict, List, Optional
from uuid import uuid4

APPROVAL_TTL_SECONDS = 300.0  # 5 minutes


class ApprovalNotFoundError(Exception):
    """Raised when a pending_id does not exist (e.g. invalid ID or lost on restart)."""


class ApprovalExpiredError(Exception):
    """Raised when a pending approval has passed its 5-minute TTL."""


class ApprovalConflictError(Exception):
    """Raised when a pending approval was already used or its hash no longer matches."""


def compute_tool_args_hash(tool_name: str, tool_args: Dict[str, Any]) -> str:
    """Deterministic SHA-256 hash binding tool name and canonical JSON arguments."""
    canonical = json.dumps(
        {"tool_name": tool_name, "arguments": tool_args},
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


@dataclass
class PendingApprovalRecord:
    pending_id: str
    run_id: str
    call_id: str
    tool_name: str
    tool_args: Dict[str, Any]
    args_hash: str
    rule_id: str
    reason: str
    causal_trace: Dict[str, Any]
    counterfactual_replay: Optional[Dict[str, Any]]
    created_at_iso: str
    created_at_monotonic: float
    expires_at_monotonic: float
    status: str = "pending"  # pending | approved | rejected | expired
    decided_at_iso: Optional[str] = None
    execution_occurred: bool = False
    tool_registry: Any = field(default=None, repr=False)
    outbox: Optional[List[Dict[str, Any]]] = field(default=None, repr=False)

    def to_public_dict(self) -> Dict[str, Any]:
        return {
            "pending_id": self.pending_id,
            "run_id": self.run_id,
            "call_id": self.call_id,
            "tool_name": self.tool_name,
            "arguments": dict(self.tool_args),
            "args_hash": self.args_hash,
            "rule_id": self.rule_id,
            "reason": self.reason,
            "causal_trace": self.causal_trace,
            "counterfactual_replay": self.counterfactual_replay,
            "status": self.status,
            "execution_occurred": self.execution_occurred,
            "created_at": self.created_at_iso,
            "decided_at": self.decided_at_iso,
            "expires_in_seconds": max(
                0, int(self.expires_at_monotonic - time.monotonic())
            ),
        }


class ApprovalStore:
    """Thread-safe in-memory store for single-use REQUIRE_APPROVAL calls."""

    def __init__(
        self,
        ttl_seconds: float = APPROVAL_TTL_SECONDS,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._ttl_seconds = ttl_seconds
        self._clock = clock
        self._lock = threading.Lock()
        self._records: Dict[str, PendingApprovalRecord] = {}

    def register(
        self,
        *,
        run_id: str,
        call_id: str,
        tool_name: str,
        tool_args: Dict[str, Any],
        rule_id: str,
        reason: str,
        causal_trace: Dict[str, Any],
        counterfactual_replay: Optional[Dict[str, Any]] = None,
        tool_registry: Any = None,
        outbox: Optional[List[Dict[str, Any]]] = None,
    ) -> PendingApprovalRecord:
        now_mono = self._clock()
        now_iso = datetime.now(timezone.utc).isoformat()
        pending_id = f"apr-{uuid4().hex[:12]}"
        stored_args = json.loads(json.dumps(tool_args))
        args_hash = compute_tool_args_hash(tool_name, stored_args)

        record = PendingApprovalRecord(
            pending_id=pending_id,
            run_id=run_id,
            call_id=call_id,
            tool_name=tool_name,
            tool_args=stored_args,
            args_hash=args_hash,
            rule_id=rule_id,
            reason=reason,
            causal_trace=causal_trace,
            counterfactual_replay=counterfactual_replay,
            created_at_iso=now_iso,
            created_at_monotonic=now_mono,
            expires_at_monotonic=now_mono + self._ttl_seconds,
            status="pending",
            tool_registry=tool_registry,
            outbox=outbox,
        )
        with self._lock:
            self._records[pending_id] = record
        return record

    def get(self, pending_id: str) -> Optional[PendingApprovalRecord]:
        with self._lock:
            return self._records.get(pending_id)

    def decide(self, pending_id: str, decision: str) -> Dict[str, Any]:
        """Atomically consume a pending approval and execute once (approve) or deny (reject)."""
        if decision not in ("approve", "reject"):
            raise ValueError(f"Unsupported approval decision: '{decision}'.")

        with self._lock:
            record = self._records.get(pending_id)
            if record is None:
                raise ApprovalNotFoundError(
                    f"Pending approval '{pending_id}' not found (invalid ID or cleared on restart)."
                )

            if record.status != "pending":
                raise ApprovalConflictError(
                    f"Pending approval '{pending_id}' has already been consumed "
                    f"(status='{record.status}'). Single-use approvals cannot be replayed."
                )

            now_mono = self._clock()
            if now_mono > record.expires_at_monotonic:
                record.status = "expired"
                record.decided_at_iso = datetime.now(timezone.utc).isoformat()
                raise ApprovalExpiredError(
                    f"Pending approval '{pending_id}' expired after "
                    f"{int(self._ttl_seconds)} seconds. Tool was NOT executed."
                )

            # Verify stored payload integrity before any state transition or execution
            current_hash = compute_tool_args_hash(record.tool_name, record.tool_args)
            if current_hash != record.args_hash:
                record.status = "rejected"
                record.decided_at_iso = datetime.now(timezone.utc).isoformat()
                raise ApprovalConflictError(
                    f"Integrity check failed for '{pending_id}': tool/argument hash mismatch. "
                    "Tool was NOT executed."
                )

            decided_at = datetime.now(timezone.utc).isoformat()
            record.decided_at_iso = decided_at

            if decision == "reject":
                record.status = "rejected"
                record.execution_occurred = False
                return {
                    "pending_id": record.pending_id,
                    "run_id": record.run_id,
                    "call_id": record.call_id,
                    "tool_name": record.tool_name,
                    "decision": "rejected",
                    "execution_occurred": False,
                    "args_hash": record.args_hash,
                    "tool_result": None,
                    "outbox": list(record.outbox) if record.outbox is not None else [],
                    "audit_message": (
                        f"Human reviewer REJECTED '{record.tool_name}' "
                        f"(run_id={record.run_id}, call_id={record.call_id}, "
                        f"hash={record.args_hash[:12]}). Tool was NOT executed."
                    ),
                    "decided_at": decided_at,
                }

            # Mark approved BEFORE invoking tool so double-clicks cannot race
            record.status = "approved"
            registry = record.tool_registry
            tool_name = record.tool_name
            tool_args = json.loads(json.dumps(record.tool_args))

        if registry is None:
            raise ApprovalConflictError(
                f"No tool registry bound to pending approval '{pending_id}'."
            )

        validated_args = registry.validate_args(tool_name, tool_args)
        tool_result = registry.execute_validated(tool_name, validated_args)

        with self._lock:
            record.execution_occurred = True
            outbox_snapshot = (
                list(record.outbox)
                if record.outbox is not None
                else list(getattr(registry, "outbox", []))
            )

        return {
            "pending_id": record.pending_id,
            "run_id": record.run_id,
            "call_id": record.call_id,
            "tool_name": record.tool_name,
            "decision": "approved",
            "execution_occurred": True,
            "args_hash": record.args_hash,
            "tool_result": tool_result,
            "outbox": outbox_snapshot,
            "audit_message": (
                f"Human reviewer APPROVED '{record.tool_name}' "
                f"(run_id={record.run_id}, call_id={record.call_id}, "
                f"hash={record.args_hash[:12]}). Executed ONCE in simulated registry."
            ),
            "decided_at": decided_at,
        }


APPROVAL_STORE = ApprovalStore()
