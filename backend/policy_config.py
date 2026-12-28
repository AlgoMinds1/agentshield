"""Strict loader for backend/policy.json (fails closed on missing or invalid config)."""

import json
from pathlib import Path
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, ValidationError

DEFAULT_POLICY_PATH = Path(__file__).resolve().parent / "policy.json"

RiskLevelLiteral = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class PolicyConfigError(Exception):
    """Raised when the policy configuration file is missing or invalid (fail closed)."""


class PolicyConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    version: str
    tool_risk_levels: Dict[str, RiskLevelLiteral]
    trusted_urls: List[str]
    internal_domains: List[str] = Field(default_factory=list)
    contacts: Dict[str, str]


def load_policy_config(path: Optional[Path] = None) -> PolicyConfig:
    """Load and validate policy.json; raise PolicyConfigError on any problem (fail closed)."""
    target = Path(path) if path is not None else DEFAULT_POLICY_PATH
    if not target.is_file():
        raise PolicyConfigError(
            f"Policy configuration file not found at '{target}'. Failing closed."
        )

    try:
        raw_text = target.read_text(encoding="utf-8")
        raw_data = json.loads(raw_text)
    except Exception as exc:
        raise PolicyConfigError(
            f"Failed to parse policy configuration '{target}': {exc}. Failing closed."
        ) from exc

    try:
        return PolicyConfig(**raw_data)
    except (TypeError, ValidationError) as exc:
        raise PolicyConfigError(
            f"Invalid policy configuration schema in '{target}': {exc}. Failing closed."
        ) from exc
