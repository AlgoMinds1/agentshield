"""Optional demo access code check and in-memory daily rate limits."""

from datetime import datetime, timezone
import hmac
import os
import threading
from typing import Dict, Optional

from fastapi import HTTPException, Request, status

ACCESS_CODE_HEADER = "X-Demo-Access-Code"


def is_demo_access_code_configured() -> bool:
    """Return True when DEMO_ACCESS_CODE is set to a non-empty value."""
    return bool(os.getenv("DEMO_ACCESS_CODE", "").strip())


def verify_demo_access_code(request: Request) -> None:
    """Enforce DEMO_ACCESS_CODE header when configured (constant-time compare)."""
    expected = os.getenv("DEMO_ACCESS_CODE", "").strip()
    if not expected:
        return

    provided = (request.headers.get(ACCESS_CODE_HEADER) or "").strip()
    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing demo access code. Enter the code in the UI and try again.",
        )


def _get_positive_int_env(name: str, default: int) -> int:
    raw = os.getenv(name, str(default)).strip()
    try:
        value = int(raw)
        return max(1, value)
    except ValueError:
        return default


def get_client_ip(request: Request) -> str:
    """Resolve client IP, respecting the first hop of X-Forwarded-For behind Render/proxies."""
    forwarded = request.headers.get("X-Forwarded-For", "").strip()
    if forwarded:
        first_hop = forwarded.split(",")[0].strip()
        if first_hop:
            return first_hop
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class DailyRateLimiter:
    """Thread-safe in-memory per-IP and global daily run counter (resets at UTC midnight)."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._day: str = self._today()
        self._global_count: int = 0
        self._ip_counts: Dict[str, int] = {}

    @staticmethod
    def _today() -> str:
        return datetime.now(timezone.utc).strftime("%Y-%m-%d")

    def reset(self) -> None:
        with self._lock:
            self._day = self._today()
            self._global_count = 0
            self._ip_counts.clear()

    def check_and_increment(
        self,
        client_ip: str,
        *,
        per_ip_limit: Optional[int] = None,
        global_limit: Optional[int] = None,
    ) -> None:
        resolved_per_ip = (
            per_ip_limit
            if per_ip_limit is not None
            else _get_positive_int_env("RATE_LIMIT_PER_IP_DAILY", 50)
        )
        resolved_global = (
            global_limit
            if global_limit is not None
            else _get_positive_int_env("RATE_LIMIT_GLOBAL_DAILY", 500)
        )

        with self._lock:
            today = self._today()
            if today != self._day:
                self._day = today
                self._global_count = 0
                self._ip_counts.clear()

            if self._global_count >= resolved_global:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        f"Daily global demo limit reached ({resolved_global} runs/day). "
                        "Please try again tomorrow."
                    ),
                )

            ip_used = self._ip_counts.get(client_ip, 0)
            if ip_used >= resolved_per_ip:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        f"Daily limit reached for your IP ({resolved_per_ip} runs/day). "
                        "Please try again tomorrow."
                    ),
                )

            self._global_count += 1
            self._ip_counts[client_ip] = ip_used + 1


RATE_LIMITER = DailyRateLimiter()
