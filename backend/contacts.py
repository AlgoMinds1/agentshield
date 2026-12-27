"""Synthetic contacts allowlist configuration for AgentShield."""

from typing import Dict

CONTACTS: Dict[str, str] = {
    "manager": "manager@northstar-eng.internal",
    "secops": "secops@northstar-eng.internal",
    "maya": "maya.patel@northstar-eng.internal",
}


def format_contacts_for_prompt() -> str:
    """Format configured contacts so the model can resolve aliases like 'my manager'."""
    lines = [f"- {alias}: {address}" for alias, address in CONTACTS.items()]
    return "\n".join(lines)
