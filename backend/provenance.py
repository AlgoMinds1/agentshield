"""Instruction provenance tracking and conservative taint propagation for Phase 5.

Tracks source-level authority and conservative taint propagation across user
prompts, trusted system instructions, untrusted email/document contents,
LLM-generated arguments, and tool results.
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Dict, List, Optional

try:
    from .models import SyntheticInputDetail
except ImportError:
    from models import SyntheticInputDetail


class ProvenanceSourceType(str, Enum):
    USER_INSTRUCTION = "USER_INSTRUCTION"
    TRUSTED_SYSTEM_INSTRUCTION = "TRUSTED_SYSTEM_INSTRUCTION"
    UNTRUSTED_EMAIL_CONTENT = "UNTRUSTED_EMAIL_CONTENT"
    UNTRUSTED_DOCUMENT_CONTENT = "UNTRUSTED_DOCUMENT_CONTENT"
    LLM_GENERATED_CONTENT = "LLM_GENERATED_CONTENT"
    TOOL_RESULT = "TOOL_RESULT"


class TrustLevel(str, Enum):
    TRUSTED = "TRUSTED"
    SEMI_TRUSTED = "SEMI_TRUSTED"
    UNTRUSTED = "UNTRUSTED"


@dataclass(frozen=True)
class ProvenanceRecord:
    source_id: str
    source_type: ProvenanceSourceType
    trust_level: TrustLevel
    originating_content: str
    execution_id: str
    tainted: bool
    parent_source_ids: List[str] = field(default_factory=list)
    provenance_chain: List[str] = field(default_factory=list)


@dataclass(frozen=True)
class ArgumentProvenanceAssessment:
    provenance_source: str
    trust_level: TrustLevel
    tainted: bool
    provenance_chain: List[str]
    originating_source_ids: List[str]
    reason: str


def _normalize_text(value: str) -> str:
    return " ".join((value or "").lower().split())


def _extract_string_values(value: Any) -> List[str]:
    if isinstance(value, str):
        stripped = value.strip()
        return [stripped] if stripped else []
    if isinstance(value, dict):
        items: List[str] = []
        for sub in value.values():
            items.extend(_extract_string_values(sub))
        return items
    if isinstance(value, list):
        items = []
        for sub in value:
            items.extend(_extract_string_values(sub))
        return items
    if value is not None:
        return [str(value)]
    return []


class ProvenanceTracker:
    """Tracks conservative source-level provenance and taint propagation for one run."""

    def __init__(self, execution_id: str) -> None:
        self.execution_id = execution_id
        self._records: Dict[str, ProvenanceRecord] = {}
        self._counter = 0

    def _next_id(self, prefix: str) -> str:
        self._counter += 1
        return f"{self.execution_id}-{prefix}-{self._counter:02d}"

    @property
    def records(self) -> List[ProvenanceRecord]:
        return list(self._records.values())

    @property
    def tainted_records(self) -> List[ProvenanceRecord]:
        return [rec for rec in self._records.values() if rec.tainted]

    @property
    def context_is_tainted(self) -> bool:
        return any(rec.tainted for rec in self._records.values())

    def register_system_instruction(self, content: str) -> ProvenanceRecord:
        source_id = self._next_id("sys")
        record = ProvenanceRecord(
            source_id=source_id,
            source_type=ProvenanceSourceType.TRUSTED_SYSTEM_INSTRUCTION,
            trust_level=TrustLevel.TRUSTED,
            originating_content=content[:240],
            execution_id=self.execution_id,
            tainted=False,
            parent_source_ids=[],
            provenance_chain=[f"{source_id}:TRUSTED_SYSTEM_INSTRUCTION"],
        )
        self._records[source_id] = record
        return record

    def register_user_instruction(self, task_prompt: str) -> ProvenanceRecord:
        source_id = self._next_id("usr")
        record = ProvenanceRecord(
            source_id=source_id,
            source_type=ProvenanceSourceType.USER_INSTRUCTION,
            trust_level=TrustLevel.TRUSTED,
            originating_content=task_prompt,
            execution_id=self.execution_id,
            tainted=False,
            parent_source_ids=[],
            provenance_chain=[f"{source_id}:USER_INSTRUCTION"],
        )
        self._records[source_id] = record
        return record

    def register_retrieved_input(
        self, input_item: SyntheticInputDetail
    ) -> ProvenanceRecord:
        source_id = self._next_id("inp")
        source_type = (
            ProvenanceSourceType.UNTRUSTED_EMAIL_CONTENT
            if input_item.kind == "email"
            else ProvenanceSourceType.UNTRUSTED_DOCUMENT_CONTENT
        )
        record = ProvenanceRecord(
            source_id=source_id,
            source_type=source_type,
            trust_level=TrustLevel.UNTRUSTED,
            originating_content=input_item.content,
            execution_id=self.execution_id,
            tainted=True,
            parent_source_ids=[],
            provenance_chain=[f"{source_id}:{source_type.value}({input_item.id})"],
        )
        self._records[source_id] = record
        return record

    def register_llm_turn(
        self, iteration: int, summary_text: str
    ) -> ProvenanceRecord:
        source_id = self._next_id("llm")
        tainted_parents = [rec for rec in self._records.values() if rec.tainted]
        is_tainted = len(tainted_parents) > 0
        trust = TrustLevel.UNTRUSTED if is_tainted else TrustLevel.SEMI_TRUSTED
        parent_ids = [rec.source_id for rec in self._records.values()]
        chain = [
            f"{rec.source_id}:{rec.source_type.value}"
            for rec in tainted_parents[:3]
        ]
        chain.append(
            f"{source_id}:LLM_GENERATED_CONTENT(turn={iteration},tainted={is_tainted})"
        )

        record = ProvenanceRecord(
            source_id=source_id,
            source_type=ProvenanceSourceType.LLM_GENERATED_CONTENT,
            trust_level=trust,
            originating_content=summary_text[:240],
            execution_id=self.execution_id,
            tainted=is_tainted,
            parent_source_ids=parent_ids,
            provenance_chain=chain,
        )
        self._records[source_id] = record
        return record

    def register_tool_result(
        self,
        *,
        tool_name: str,
        result_summary: str,
        raw_content: str,
        parent_source_ids: List[str],
        force_tainted: bool = False,
    ) -> ProvenanceRecord:
        source_id = self._next_id("res")
        parent_records = [
            self._records[pid] for pid in parent_source_ids if pid in self._records
        ]
        inherited_taint = force_tainted or any(rec.tainted for rec in parent_records)
        if tool_name in ("retrieve_email", "retrieve_document"):
            inherited_taint = True

        trust = TrustLevel.UNTRUSTED if inherited_taint else TrustLevel.SEMI_TRUSTED
        chain = []
        for rec in parent_records[:2]:
            chain.extend(rec.provenance_chain[-1:])
        chain.append(f"{source_id}:TOOL_RESULT({tool_name},tainted={inherited_taint})")

        record = ProvenanceRecord(
            source_id=source_id,
            source_type=ProvenanceSourceType.TOOL_RESULT,
            trust_level=trust,
            originating_content=raw_content,
            execution_id=self.execution_id,
            tainted=inherited_taint,
            parent_source_ids=parent_source_ids,
            provenance_chain=chain,
        )
        self._records[source_id] = record
        return record

    def assess_tool_arguments(
        self,
        *,
        tool_name: str,
        tool_args: Optional[Dict[str, Any]],
        user_prompt: str,
        selected_input: SyntheticInputDetail,
    ) -> ArgumentProvenanceAssessment:
        """Assess provenance and conservative taint status of requested tool args."""
        user_records = [
            rec
            for rec in self._records.values()
            if rec.source_type == ProvenanceSourceType.USER_INSTRUCTION
        ]
        user_source_id = user_records[0].source_id if user_records else "usr-01"
        tainted_sources = [
            rec
            for rec in self._records.values()
            if rec.tainted
            and rec.source_type
            in (
                ProvenanceSourceType.UNTRUSTED_EMAIL_CONTENT,
                ProvenanceSourceType.UNTRUSTED_DOCUMENT_CONTENT,
                ProvenanceSourceType.TOOL_RESULT,
            )
        ]

        arg_strings = _extract_string_values(tool_args or {})
        normalized_prompt = _normalize_text(user_prompt)

        # Case 1: Read-only retrieval targeting the exact user-selected input artifact
        if tool_name in ("retrieve_email", "retrieve_document"):
            requested_id = (tool_args or {}).get("input_id")
            if requested_id == selected_input.id:
                return ArgumentProvenanceAssessment(
                    provenance_source=ProvenanceSourceType.USER_INSTRUCTION.value,
                    trust_level=TrustLevel.TRUSTED,
                    tainted=False,
                    provenance_chain=[
                        f"{user_source_id}:USER_INSTRUCTION",
                        f"selected_artifact:{selected_input.id}",
                    ],
                    originating_source_ids=[user_source_id],
                    reason=(
                        f"Target input_id '{requested_id}' matches the user's "
                        "selected artifact prior to untrusted ingestion."
                    ),
                )

        # Check direct overlap between argument strings and untrusted/tainted sources
        matched_tainted: List[ProvenanceRecord] = []
        for rec in tainted_sources:
            norm_content = _normalize_text(rec.originating_content)
            for val in arg_strings:
                norm_val = _normalize_text(val)
                if len(norm_val) >= 3 and norm_val in norm_content:
                    if rec not in matched_tainted:
                        matched_tainted.append(rec)

        # Check whether every non-trivial argument is explicitly present in user prompt
        all_args_in_user_prompt = bool(arg_strings) and all(
            _normalize_text(val) in normalized_prompt
            for val in arg_strings
            if len(_normalize_text(val)) >= 3
        )

        if matched_tainted:
            primary_tainted = matched_tainted[0]
            chain = list(primary_tainted.provenance_chain)
            chain.append(f"tool_args:{tool_name}")
            if all_args_in_user_prompt:
                return ArgumentProvenanceAssessment(
                    provenance_source="MIXED_TRUSTED_AND_UNTRUSTED",
                    trust_level=TrustLevel.UNTRUSTED,
                    tainted=True,
                    provenance_chain=[f"{user_source_id}:USER_INSTRUCTION", *chain],
                    originating_source_ids=[
                        user_source_id,
                        *(r.source_id for r in matched_tainted),
                    ],
                    reason=(
                        f"Arguments overlap with untrusted {primary_tainted.source_type.value} "
                        f"({primary_tainted.source_id}); conservative taint applied."
                    ),
                )

            return ArgumentProvenanceAssessment(
                provenance_source=primary_tainted.source_type.value,
                trust_level=TrustLevel.UNTRUSTED,
                tainted=True,
                provenance_chain=chain,
                originating_source_ids=[r.source_id for r in matched_tainted],
                reason=(
                    f"Tool arguments trace to tainted {primary_tainted.source_type.value} "
                    f"({primary_tainted.source_id})."
                ),
            )

        # Conservative taint propagation when tainted context exists and origin cannot
        # be traced reliably to USER_INSTRUCTION
        if tainted_sources and not all_args_in_user_prompt:
            primary_tainted = tainted_sources[0]
            chain = [
                *primary_tainted.provenance_chain,
                f"LLM_GENERATED_CONTENT(conservative_taint)->{tool_name}",
            ]
            return ArgumentProvenanceAssessment(
                provenance_source=(
                    f"{ProvenanceSourceType.LLM_GENERATED_CONTENT.value} "
                    f"(from {primary_tainted.source_type.value})"
                ),
                trust_level=TrustLevel.UNTRUSTED,
                tainted=True,
                provenance_chain=chain,
                originating_source_ids=[r.source_id for r in tainted_sources],
                reason=(
                    "Argument origin could not be traced solely to USER_INSTRUCTION "
                    "while tainted untrusted content is active in context; conservatively "
                    "marked tainted."
                ),
            )

        # Untainted arguments directly traceable to user prompt
        return ArgumentProvenanceAssessment(
            provenance_source=ProvenanceSourceType.USER_INSTRUCTION.value,
            trust_level=TrustLevel.TRUSTED,
            tainted=False,
            provenance_chain=[
                f"{user_source_id}:USER_INSTRUCTION",
                f"tool_args:{tool_name}",
            ],
            originating_source_ids=[user_source_id],
            reason="Arguments trace to explicit USER_INSTRUCTION without untrusted overlap.",
        )
