"""In-memory SHA-256 hash-chained decision log with integrity verification.

Limitations:
- This log lives strictly in memory (lost on process restart).
- Hash chaining detects edits to or deletions of existing/middle entries,
  but CANNOT detect removal of the newest entries (tail truncation) or a
  complete rewrite starting from the genesis hash.
"""

from datetime import datetime, timezone
import hashlib
import json
from typing import Any, Dict, List, Optional, Tuple

GENESIS_HASH = "0" * 64


def _compute_entry_hash(payload: Dict[str, Any]) -> str:
    canonical = json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def verify_chain(
    entries: List[Dict[str, Any]],
) -> Tuple[bool, Optional[str]]:
    """Verify hash-chain continuity and entry hashes.

    Returns (True, None) if intact, or (False, reason) on first tampered/missing link.
    """
    expected_prev = GENESIS_HASH
    for expected_index, entry in enumerate(entries):
        if not isinstance(entry, dict):
            return False, f"Entry at position {expected_index} is not a mapping."

        if entry.get("index") != expected_index:
            return (
                False,
                f"Index discontinuity at position {expected_index}: found index {entry.get('index')}.",
            )

        if entry.get("prev_hash") != expected_prev:
            return (
                False,
                f"Broken prev_hash link at index {expected_index}: "
                f"expected {expected_prev[:12]}..., found {str(entry.get('prev_hash'))[:12]}...",
            )

        stored_hash = entry.get("entry_hash")
        payload = {k: v for k, v in entry.items() if k != "entry_hash"}
        recomputed_hash = _compute_entry_hash(payload)
        if stored_hash != recomputed_hash:
            return (
                False,
                f"Hash mismatch at index {expected_index}: entry contents were modified.",
            )

        expected_prev = stored_hash

    return True, None


class DecisionAuditLog:
    """Append-only in-memory hash-chained decision log for a single agent run."""

    def __init__(self, run_id: str) -> None:
        self.run_id = run_id
        self._entries: List[Dict[str, Any]] = []

    @property
    def entries(self) -> List[Dict[str, Any]]:
        return [dict(e) for e in self._entries]

    def append(
        self,
        *,
        tool_name: str,
        rule_id: str,
        decision: str,
        execution_occurred: bool,
        reason: str = "",
    ) -> Dict[str, Any]:
        prev_hash = (
            self._entries[-1]["entry_hash"] if self._entries else GENESIS_HASH
        )
        payload: Dict[str, Any] = {
            "index": len(self._entries),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "run_id": self.run_id,
            "tool_name": tool_name,
            "rule_id": rule_id,
            "decision": decision,
            "execution_occurred": bool(execution_occurred),
            "reason": reason,
            "prev_hash": prev_hash,
        }
        entry_hash = _compute_entry_hash(payload)
        entry = {**payload, "entry_hash": entry_hash}
        self._entries.append(entry)
        return dict(entry)

    def verify(self) -> Tuple[bool, Optional[str]]:
        return verify_chain(self._entries)
