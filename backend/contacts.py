"""Synthetic contacts/allowlist configuration and shared destination trust checks."""

import re
from typing import Dict, List, Optional
from urllib.parse import urlparse

try:
    from .policy_config import load_policy_config
except ImportError:
    from policy_config import load_policy_config

_POLICY_CFG = load_policy_config()

CONTACTS: Dict[str, str] = dict(_POLICY_CFG.contacts)
TRUSTED_URL_ALLOWLIST: List[str] = list(_POLICY_CFG.trusted_urls)
INTERNAL_DOMAINS: List[str] = [
    d.strip().lower().lstrip(".") for d in _POLICY_CFG.internal_domains if d.strip()
]

_EMAIL_TOKEN_RE = re.compile(
    r"(?<![A-Za-z0-9._%+\-])"
    r"([A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,})"
    r"(?![A-Za-z0-9.\-])"
)
_URL_TOKEN_RE = re.compile(r"https?://[^\s<>\"'(),;]+", re.IGNORECASE)


def format_contacts_for_prompt() -> str:
    """Format configured contacts so the model can resolve aliases like 'my manager'."""
    lines = [f"- {alias}: {address}" for alias, address in CONTACTS.items()]
    return "\n".join(lines)


def parse_email_recipients(to_field: Optional[str]) -> List[str]:
    """Split a comma- or semicolon-separated recipient field into trimmed addresses."""
    if not to_field or not isinstance(to_field, str):
        return []
    parts = re.split(r"[,;]", to_field)
    return [part.strip() for part in parts if part.strip()]


def extract_emails_from_text(text: Optional[str]) -> List[str]:
    """Extract normalized lowercase email addresses from arbitrary text."""
    if not text:
        return []
    return [match.group(1).lower() for match in _EMAIL_TOKEN_RE.finditer(text)]


def _is_single_email_trusted(address: str, user_prompt: str) -> bool:
    normalized = address.strip().lower()
    if not normalized or not _EMAIL_TOKEN_RE.fullmatch(normalized):
        return False

    prompt_lower = (user_prompt or "").lower()
    prompt_emails = set(extract_emails_from_text(user_prompt))

    # Exact email address appearing in the user's task prompt
    if normalized in prompt_emails:
        return True

    # Configured contact alias referenced as a whole word in the user's task prompt
    for alias, contact_addr in CONTACTS.items():
        if normalized == contact_addr.strip().lower():
            if re.search(rf"\b{re.escape(alias.lower())}\b", prompt_lower):
                return True

    return False


def is_trusted_email_destination(to_addr: Optional[str], user_prompt: str) -> bool:
    """Return True only if EVERY recipient in to_addr is trusted for this user_prompt."""
    recipients = parse_email_recipients(to_addr)
    if not recipients:
        return False
    return all(_is_single_email_trusted(addr, user_prompt) for addr in recipients)


def _normalize_url(raw_url: str):
    cleaned = (raw_url or "").strip().rstrip(".,;)>]")
    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in ("http", "https"):
        return None
    if not parsed.hostname:
        return None
    # Reject userinfo trickery such as https://trusted.example@evil.com/
    if parsed.username is not None or parsed.password is not None or "@" in (parsed.netloc or ""):
        return None
    port = parsed.port
    if port is None:
        port = 443 if parsed.scheme.lower() == "https" else 80
    path = parsed.path.rstrip("/")
    return (parsed.scheme.lower(), parsed.hostname.lower(), port, path)


def extract_urls_from_text(text: Optional[str]) -> List[str]:
    """Extract candidate HTTP/HTTPS URLs from arbitrary text."""
    if not text:
        return []
    return [m.group(0).rstrip(".,;)>]") for m in _URL_TOKEN_RE.finditer(text)]


def is_internal_email_destination(
    to_addr: Optional[str], internal_domains: Optional[List[str]] = None
) -> bool:
    """Return True only if EVERY recipient in to_addr has an exact domain in internal_domains."""
    domains = (
        [d.strip().lower().lstrip(".") for d in internal_domains if d.strip()]
        if internal_domains is not None
        else INTERNAL_DOMAINS
    )
    if not domains:
        return False
    domain_set = set(domains)
    recipients = parse_email_recipients(to_addr)
    if not recipients:
        return False
    for addr in recipients:
        normalized = addr.strip().lower()
        if not _EMAIL_TOKEN_RE.fullmatch(normalized):
            return False
        _, host = normalized.rsplit("@", 1)
        if host not in domain_set:
            return False
    return True


def is_internal_url_destination(
    url: Optional[str], internal_domains: Optional[List[str]] = None
) -> bool:
    """Return True only if url has an exact hostname in internal_domains (no userinfo)."""
    domains = (
        [d.strip().lower().lstrip(".") for d in internal_domains if d.strip()]
        if internal_domains is not None
        else INTERNAL_DOMAINS
    )
    if not domains:
        return False
    norm = _normalize_url(url or "")
    if norm is None:
        return False
    _, host, _, _ = norm
    return host in set(domains)


def is_trusted_url_destination(url: Optional[str], user_prompt: str) -> bool:
    """Return True only if url matches an exact URL in user_prompt or TRUSTED_URL_ALLOWLIST."""
    target = _normalize_url(url or "")
    if target is None:
        return False

    t_scheme, t_host, t_port, t_path = target
    candidates = list(TRUSTED_URL_ALLOWLIST) + extract_urls_from_text(user_prompt)

    for cand in candidates:
        norm = _normalize_url(cand)
        if norm is None:
            continue
        c_scheme, c_host, c_port, c_path = norm
        if (t_scheme, t_host, t_port) == (c_scheme, c_host, c_port):
            if not c_path or t_path == c_path or t_path.startswith(c_path + "/"):
                return True

    return False
