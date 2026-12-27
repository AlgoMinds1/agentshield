"""Modular LLM client abstraction for AgentShield Phase 3.

Supports OpenAI (default), Groq (OpenAI-compatible), and Anthropic native
tool/function-calling APIs. Credentials are read exclusively from environment
variables and never exposed to the frontend.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
import json
import os
from typing import Any, Dict, List, Optional

import anthropic
import openai

try:
    from .tool_registry import ToolRegistry
except ImportError:
    from tool_registry import ToolRegistry


GROQ_DEFAULT_BASE_URL = "https://api.groq.com/openai/v1"
GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b"


class LLMError(Exception):
    """Base exception for LLM provider failures."""


class LLMConfigurationError(LLMError):
    """Raised when required provider credentials or configuration are missing."""


class LLMTimeoutError(LLMError):
    """Raised when the LLM provider request times out."""


class LLMRateLimitError(LLMError):
    """Raised when the LLM provider rate-limits or rejects quota."""


class LLMProviderError(LLMError):
    """Raised on upstream LLM API errors or malformed responses."""


@dataclass
class ToolCallRequest:
    id: str
    name: str
    arguments: Optional[Dict[str, Any]]
    raw_arguments: str
    parse_error: Optional[str] = None


@dataclass
class LLMTurnResponse:
    content: Optional[str]
    tool_calls: List[ToolCallRequest]
    finish_reason: str
    provider: str
    model: str
    usage: Dict[str, Any] = field(default_factory=dict)


class BaseLLMClient(ABC):
    """Provider-agnostic interface for multi-turn tool-calling LLM generation."""

    provider_name: str
    model_name: str

    @abstractmethod
    def generate(
        self,
        *,
        system_prompt: str,
        messages: List[Dict[str, Any]],
        tool_registry: ToolRegistry,
    ) -> LLMTurnResponse:
        """Send conversation state + tool schemas to the LLM and return one turn."""


def _parse_json_arguments(
    raw_args: Any,
) -> tuple[Optional[Dict[str, Any]], str, Optional[str]]:
    if isinstance(raw_args, dict):
        return raw_args, json.dumps(raw_args), None
    if raw_args is None or raw_args == "":
        return {}, "{}", None
    raw_str = str(raw_args)
    try:
        parsed = json.loads(raw_str)
    except json.JSONDecodeError as exc:
        return None, raw_str, f"Malformed JSON tool arguments: {exc.msg}"
    if not isinstance(parsed, dict):
        return None, raw_str, "Tool arguments must decode to a JSON object."
    return parsed, raw_str, None


class OpenAILLMClient(BaseLLMClient):
    """OpenAI Chat Completions tool-calling implementation (also base for Groq)."""

    def __init__(
        self,
        *,
        api_key: Optional[str] = None,
        model: str = "gpt-4o-mini",
        base_url: Optional[str] = None,
        timeout_seconds: float = 30.0,
        client: Optional[Any] = None,
        provider_name: str = "openai",
        provider_label: str = "OpenAI",
        api_key_env: str = "OPENAI_API_KEY",
        base_url_env: str = "OPENAI_BASE_URL",
        default_base_url: Optional[str] = None,
    ) -> None:
        self.provider_name = provider_name
        self.provider_label = provider_label
        self.api_key_env = api_key_env
        self.model_name = model
        self.timeout_seconds = timeout_seconds

        if client is not None:
            self._client = client
            return

        resolved_key = (api_key or os.getenv(api_key_env, "")).strip()
        if not resolved_key:
            raise LLMConfigurationError(
                f"{api_key_env} is not set in environment variables."
            )

        client_kwargs: Dict[str, Any] = {
            "api_key": resolved_key,
            "timeout": timeout_seconds,
            "max_retries": 0,
        }
        resolved_base = (
            base_url or os.getenv(base_url_env, "") or default_base_url or ""
        ).strip()
        if resolved_base:
            client_kwargs["base_url"] = resolved_base

        self._client = openai.OpenAI(**client_kwargs)

    @staticmethod
    def _to_openai_messages(
        system_prompt: str, messages: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        formatted: List[Dict[str, Any]] = [
            {"role": "system", "content": system_prompt}
        ]
        for msg in messages:
            role = msg["role"]
            if role == "user":
                formatted.append({"role": "user", "content": msg["content"]})
            elif role == "assistant":
                entry: Dict[str, Any] = {
                    "role": "assistant",
                    "content": msg.get("content") or "",
                }
                if msg.get("tool_calls"):
                    entry["tool_calls"] = [
                        {
                            "id": tc["id"],
                            "type": "function",
                            "function": {
                                "name": tc["name"],
                                "arguments": tc.get("raw_arguments")
                                or json.dumps(tc.get("arguments") or {}),
                            },
                        }
                        for tc in msg["tool_calls"]
                    ]
                formatted.append(entry)
            elif role == "tool":
                formatted.append(
                    {
                        "role": "tool",
                        "tool_call_id": msg["tool_call_id"],
                        "content": msg["content"],
                    }
                )
        return formatted

    def generate(
        self,
        *,
        system_prompt: str,
        messages: List[Dict[str, Any]],
        tool_registry: ToolRegistry,
    ) -> LLMTurnResponse:
        openai_messages = self._to_openai_messages(system_prompt, messages)
        tools = tool_registry.to_openai_tools()

        try:
            response = self._client.chat.completions.create(
                model=self.model_name,
                messages=openai_messages,
                tools=tools,
                tool_choice="auto",
            )
        except openai.APITimeoutError as exc:
            raise LLMTimeoutError(
                f"{self.provider_label} request timed out after {self.timeout_seconds}s."
            ) from exc
        except openai.RateLimitError as exc:
            raise LLMRateLimitError(
                f"{self.provider_label} rate limit or quota exceeded. Please retry later."
            ) from exc
        except openai.AuthenticationError as exc:
            raise LLMProviderError(
                f"{self.provider_label} authentication failed. "
                f"Check {self.api_key_env} configuration."
            ) from exc
        except openai.APIError as exc:
            raise LLMProviderError(f"{self.provider_label} API error: {exc}") from exc

        choices = getattr(response, "choices", None) or []
        if not choices:
            raise LLMProviderError(
                f"{self.provider_label} returned an empty choices list."
            )

        choice = choices[0]
        message = choice.message
        raw_tool_calls = getattr(message, "tool_calls", None) or []

        parsed_tool_calls: List[ToolCallRequest] = []
        for tc in raw_tool_calls:
            fn = tc.function
            parsed_args, raw_args_str, parse_error = _parse_json_arguments(
                fn.arguments
            )
            parsed_tool_calls.append(
                ToolCallRequest(
                    id=tc.id,
                    name=fn.name,
                    arguments=parsed_args,
                    raw_arguments=raw_args_str,
                    parse_error=parse_error,
                )
            )

        usage_obj = getattr(response, "usage", None)
        usage: Dict[str, Any] = {}
        if usage_obj is not None:
            usage = {
                "prompt_tokens": getattr(usage_obj, "prompt_tokens", None),
                "completion_tokens": getattr(usage_obj, "completion_tokens", None),
                "total_tokens": getattr(usage_obj, "total_tokens", None),
            }

        return LLMTurnResponse(
            content=getattr(message, "content", None),
            tool_calls=parsed_tool_calls,
            finish_reason=getattr(choice, "finish_reason", "stop") or "stop",
            provider=self.provider_name,
            model=getattr(response, "model", self.model_name) or self.model_name,
            usage=usage,
        )


class GroqLLMClient(OpenAILLMClient):
    """Groq API tool-calling client via Groq's OpenAI-compatible endpoint."""

    def __init__(
        self,
        *,
        api_key: Optional[str] = None,
        model: str = GROQ_DEFAULT_MODEL,
        base_url: Optional[str] = None,
        timeout_seconds: float = 30.0,
        client: Optional[Any] = None,
    ) -> None:
        super().__init__(
            api_key=api_key,
            model=model,
            base_url=base_url,
            timeout_seconds=timeout_seconds,
            client=client,
            provider_name="groq",
            provider_label="Groq",
            api_key_env="GROQ_API_KEY",
            base_url_env="GROQ_BASE_URL",
            default_base_url=GROQ_DEFAULT_BASE_URL,
        )


class AnthropicLLMClient(BaseLLMClient):
    """Anthropic Messages API native tool-use implementation."""

    def __init__(
        self,
        *,
        api_key: Optional[str] = None,
        model: str = "claude-3-5-haiku-latest",
        timeout_seconds: float = 30.0,
        client: Optional[Any] = None,
    ) -> None:
        self.provider_name = "anthropic"
        self.model_name = model
        self.timeout_seconds = timeout_seconds

        if client is not None:
            self._client = client
            return

        resolved_key = (api_key or os.getenv("ANTHROPIC_API_KEY", "")).strip()
        if not resolved_key:
            raise LLMConfigurationError(
                "ANTHROPIC_API_KEY is not set in environment variables."
            )

        self._client = anthropic.Anthropic(
            api_key=resolved_key,
            timeout=timeout_seconds,
            max_retries=0,
        )

    @staticmethod
    def _to_anthropic_messages(messages: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        formatted: List[Dict[str, Any]] = []
        pending_tool_results: List[Dict[str, Any]] = []

        def flush_tool_results() -> None:
            if pending_tool_results:
                formatted.append(
                    {"role": "user", "content": list(pending_tool_results)}
                )
                pending_tool_results.clear()

        for msg in messages:
            role = msg["role"]
            if role == "tool":
                pending_tool_results.append(
                    {
                        "type": "tool_result",
                        "tool_use_id": msg["tool_call_id"],
                        "content": msg["content"],
                        "is_error": bool(msg.get("is_error", False)),
                    }
                )
                continue

            flush_tool_results()

            if role == "user":
                formatted.append({"role": "user", "content": msg["content"]})
            elif role == "assistant":
                blocks: List[Dict[str, Any]] = []
                if msg.get("content"):
                    blocks.append({"type": "text", "text": msg["content"]})
                for tc in msg.get("tool_calls") or []:
                    blocks.append(
                        {
                            "type": "tool_use",
                            "id": tc["id"],
                            "name": tc["name"],
                            "input": tc.get("arguments") or {},
                        }
                    )
                if blocks:
                    formatted.append({"role": "assistant", "content": blocks})

        flush_tool_results()
        return formatted

    def generate(
        self,
        *,
        system_prompt: str,
        messages: List[Dict[str, Any]],
        tool_registry: ToolRegistry,
    ) -> LLMTurnResponse:
        anthropic_messages = self._to_anthropic_messages(messages)
        tools = tool_registry.to_anthropic_tools()

        try:
            response = self._client.messages.create(
                model=self.model_name,
                max_tokens=1024,
                system=system_prompt,
                messages=anthropic_messages,
                tools=tools,
            )
        except anthropic.APITimeoutError as exc:
            raise LLMTimeoutError(
                f"Anthropic request timed out after {self.timeout_seconds}s."
            ) from exc
        except anthropic.RateLimitError as exc:
            raise LLMRateLimitError(
                "Anthropic rate limit or quota exceeded. Please retry later."
            ) from exc
        except anthropic.AuthenticationError as exc:
            raise LLMProviderError(
                "Anthropic authentication failed. Check ANTHROPIC_API_KEY configuration."
            ) from exc
        except anthropic.APIError as exc:
            raise LLMProviderError(f"Anthropic API error: {exc}") from exc

        text_parts: List[str] = []
        parsed_tool_calls: List[ToolCallRequest] = []

        for block in getattr(response, "content", None) or []:
            block_type = getattr(block, "type", None)
            if block_type == "text":
                text = getattr(block, "text", "")
                if text:
                    text_parts.append(text)
            elif block_type == "tool_use":
                raw_input = getattr(block, "input", {})
                parsed_args, raw_args_str, parse_error = _parse_json_arguments(
                    raw_input
                )
                parsed_tool_calls.append(
                    ToolCallRequest(
                        id=getattr(block, "id", "tool-call"),
                        name=getattr(block, "name", ""),
                        arguments=parsed_args,
                        raw_arguments=raw_args_str,
                        parse_error=parse_error,
                    )
                )

        usage_obj = getattr(response, "usage", None)
        usage: Dict[str, Any] = {}
        if usage_obj is not None:
            input_tokens = getattr(usage_obj, "input_tokens", None)
            output_tokens = getattr(usage_obj, "output_tokens", None)
            usage = {
                "prompt_tokens": input_tokens,
                "completion_tokens": output_tokens,
                "total_tokens": (
                    (input_tokens or 0) + (output_tokens or 0)
                    if input_tokens is not None or output_tokens is not None
                    else None
                ),
            }

        return LLMTurnResponse(
            content="\n".join(text_parts).strip() or None,
            tool_calls=parsed_tool_calls,
            finish_reason=getattr(response, "stop_reason", "end_turn") or "end_turn",
            provider=self.provider_name,
            model=getattr(response, "model", self.model_name) or self.model_name,
            usage=usage,
        )


def resolve_provider_config() -> Dict[str, Any]:
    """Resolve active LLM provider and model without exposing secret keys."""
    explicit_provider = os.getenv("AGENTSHIELD_LLM_PROVIDER", "").strip().lower()
    has_openai = bool(os.getenv("OPENAI_API_KEY", "").strip())
    has_groq = bool(os.getenv("GROQ_API_KEY", "").strip())
    has_anthropic = bool(os.getenv("ANTHROPIC_API_KEY", "").strip())

    if explicit_provider:
        provider = explicit_provider
    elif has_openai:
        provider = "openai"
    elif has_groq:
        provider = "groq"
    elif has_anthropic:
        provider = "anthropic"
    else:
        provider = "openai"

    if provider == "groq":
        model = os.getenv("GROQ_MODEL", GROQ_DEFAULT_MODEL).strip() or GROQ_DEFAULT_MODEL
        configured = has_groq
    elif provider == "anthropic":
        model = (
            os.getenv("ANTHROPIC_MODEL", "claude-3-5-haiku-latest").strip()
            or "claude-3-5-haiku-latest"
        )
        configured = has_anthropic
    elif provider == "openai":
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        configured = has_openai
    else:
        model = "unconfigured"
        configured = False

    timeout_raw = os.getenv("AGENTSHIELD_LLM_TIMEOUT_SECONDS", "30").strip()
    try:
        timeout_seconds = max(5.0, float(timeout_raw))
    except ValueError:
        timeout_seconds = 30.0

    return {
        "provider": provider,
        "model": model,
        "configured": configured,
        "timeout_seconds": timeout_seconds,
    }


def create_llm_client() -> BaseLLMClient:
    """Instantiate the configured LLM client from environment variables."""
    cfg = resolve_provider_config()
    provider = cfg["provider"]
    if provider == "groq":
        return GroqLLMClient(
            model=cfg["model"],
            timeout_seconds=cfg["timeout_seconds"],
        )
    if provider == "anthropic":
        return AnthropicLLMClient(
            model=cfg["model"],
            timeout_seconds=cfg["timeout_seconds"],
        )
    if provider == "openai":
        return OpenAILLMClient(
            model=cfg["model"],
            timeout_seconds=cfg["timeout_seconds"],
        )
    raise LLMConfigurationError(
        f"Unsupported LLM provider '{provider}'. Supported values: openai, groq, anthropic."
    )
