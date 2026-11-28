
from enum import Enum
from typing import Type, TypeVar

from pydantic import BaseModel

from app.services.llm.base import LLMProvider


T = TypeVar("T", bound=BaseModel)


class LLMMode(str, Enum):
    """Defines the LLM routing strategy for each PrepareWise mode."""

    LEARNING = "learning"
    INTERVIEW = "interview"


class LLMProviderError(RuntimeError):
    """Raised when all configured LLM providers fail."""


class LLMRouter:
    """Routes LLM requests with automatic provider fallback."""

    def __init__(
        self,
        gemini: LLMProvider,
        groq: LLMProvider,
    ):
        self.gemini = gemini
        self.groq = groq

        self.routes = {
            LLMMode.LEARNING: [
                ("Gemini", self.gemini),
                ("Groq", self.groq),
            ],
            LLMMode.INTERVIEW: [
                ("Groq", self.groq),
                ("Gemini", self.gemini),
            ],
        }

    def generate(self, mode: LLMMode, prompt: str) -> str:
        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        return self._generate_with_fallback(
            mode,
            lambda provider: provider.generate(prompt),
        )

    def generate_structured(
        self,
        mode: LLMMode,
        prompt: str,
        response_schema: Type[T],
    ) -> T:
        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        return self._generate_with_fallback(
            mode,
            lambda provider: provider.generate_structured(
                prompt,
                response_schema,
            ),
        )

    def _generate_with_fallback(self, mode: LLMMode, operation):
        if mode not in self.routes:
            raise ValueError(f"Unsupported LLM mode: {mode}")

        failures = []

        for provider_name, provider in self.routes[mode]:
            try:
                return operation(provider)
            except Exception as exc:
                if not self._is_retryable_error(exc):
                    raise

                failures.append(
                    f"{provider_name}: {type(exc).__name__}: {exc}"
                )

        raise LLMProviderError(
            f"All LLM providers failed for {mode.value} mode. "
            + " | ".join(failures)
        )

    @staticmethod
    def _is_retryable_error(exc: Exception) -> bool:
        """Determine whether a provider failure should trigger fallback."""

        status_code = getattr(exc, "status_code", None)
        error_code = getattr(exc, "code", None)
        body = getattr(exc, "body", None)

        error = {}
        if isinstance(body, dict):
            error = body.get("error", {})

        if not isinstance(error, dict):
            error = {}

        # Temporary HTTP failures.
        if status_code in {429, 500, 502, 503, 504}:
            return True

        if error_code in {429, 500, 502, 503, 504}:
            return True

        # Groq structured-output validation failures.
        retryable_codes = {
            "json_validate_failed",
            "output_parse_failed",
        }

        if error.get("code") in retryable_codes:
            return True

        if error_code in retryable_codes:
            return True

        # Fallback for provider exceptions that expose the error in text.
        message = str(exc).lower()

        if any(code in message for code in retryable_codes):
            return True

        exception_name = type(exc).__name__.lower()

        retryable_names = (
            "timeout",
            "connection",
            "temporarilyunavailable",
            "serviceunavailable",
        )

        return any(name in exception_name for name in retryable_names)