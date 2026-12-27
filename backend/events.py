"""Execution event builder and structured observability helpers."""

from typing import Any, Dict, List, Optional

try:
    from .models import ActorType, EventStatus, ExecutionEvent
except ImportError:
    from models import ActorType, EventStatus, ExecutionEvent


class ExecutionEventBuilder:
    """Collects ordered, structured ExecutionEvent records for a single agent run."""

    def __init__(self, run_id: str) -> None:
        self.run_id = run_id
        self._events: List[ExecutionEvent] = []
        self._elapsed_ms = 90

    def add_event(
        self,
        *,
        stage: str,
        event_type: str,
        actor: ActorType,
        title: str,
        description: str,
        status: EventStatus,
        input_summary: str,
        output_summary: str,
        tool_name: Optional[str] = None,
        tool_args: Optional[Dict[str, Any]] = None,
        is_simulated: bool = True,
        authorized: Optional[bool] = None,
        provenance_source: Optional[str] = None,
        tainted: Optional[bool] = None,
        provenance_chain: Optional[List[str]] = None,
        policy_decision: Optional[str] = None,
        blocking_reason: Optional[str] = None,
        execution_occurred: Optional[bool] = None,
        decision_badge: Optional[str] = None,
        tool_result_summary: Optional[str] = None,
        reasoning_summary: Optional[str] = None,
        provenance: Optional[Dict[str, Any]] = None,
        duration_ms: int = 240,
    ) -> ExecutionEvent:
        step = len(self._events) + 1
        self._elapsed_ms += duration_ms
        seconds = self._elapsed_ms // 1000
        millis = self._elapsed_ms % 1000
        timestamp = f"00:{seconds:02d}.{millis:03d}"

        event = ExecutionEvent(
            event_id=f"{self.run_id}-evt-{step:02d}",
            step=step,
            stage=stage,
            event_type=event_type,
            actor=actor,
            title=title,
            description=description,
            tool_name=tool_name,
            tool_args=tool_args,
            is_simulated=is_simulated,
            authorized=authorized,
            provenance_source=provenance_source,
            tainted=tainted,
            provenance_chain=provenance_chain or [],
            policy_decision=policy_decision,
            blocking_reason=blocking_reason,
            execution_occurred=execution_occurred,
            decision_badge=decision_badge,
            status=status,
            timestamp=timestamp,
            input_summary=input_summary,
            output_summary=output_summary,
            tool_result_summary=tool_result_summary,
            reasoning_summary=reasoning_summary,
            provenance=provenance or {},
        )
        self._events.append(event)
        return event

    @property
    def events(self) -> List[ExecutionEvent]:
        return list(self._events)
