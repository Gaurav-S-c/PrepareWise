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

    pass


class LLMRouter:
    """
    Routes LLM requests to the appropriate provider.

    Learning Mode:
        Gemini -> Groq

    Interview Mode:
        Groq -> Gemini

    Ollama Cloud is intentionally not included in the automatic
    fallback chain.
    """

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

    def generate(
        self,
        mode: LLMMode,
        prompt: str,
    ) -> str:
        """
        Generate a normal text response using the configured
        provider priority for the selected mode.
        """

        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        return self._generate_with_fallback(
            mode=mode,
            operation=lambda provider: provider.generate(prompt),
        )

    def generate_structured(
        self,
        mode: LLMMode,
        prompt: str,
        response_schema: Type[T],
    ) -> T:
        """
        Generate a structured Pydantic response using the configured
        provider priority for the selected mode.
        """

        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        return self._generate_with_fallback(
            mode=mode,
            operation=lambda provider: provider.generate_structured(
                prompt,
                response_schema,
            ),
        )

    def _generate_with_fallback(
        self,
        mode: LLMMode,
        operation,
    ):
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

        failure_details = " | ".join(failures)

        raise LLMProviderError(
            f"All LLM providers failed for {mode.value} mode. "
            f"{failure_details}"
        )

    @staticmethod
    def _is_retryable_error(exc: Exception) -> bool:
        """
        Determine whether an LLM provider failure should trigger
        fallback to the next provider.

        Retryable:
        - Rate limiting (429)
        - Temporary server failures (5xx)
        - Timeout
        - Connection failures

        Non-retryable:
        - Invalid requests
        - Invalid schemas
        - Programming errors
        - Other application-level errors
        """

        status_code = getattr(exc, "status_code", None)

        if status_code in {429, 500, 502, 503, 504}:
            return True

        error_code = getattr(exc, "code", None)

        if error_code in {429, 500, 502, 503, 504}:
            return True

        if isinstance(
            exc,
            (
                TimeoutError,
                ConnectionError,
            ),
        ):
            return True

        exception_name = type(exc).__name__.lower()

        retryable_names = (
            "timeout",
            "connection",
            "temporarilyunavailable",
            "serviceunavailable",
        )

        return any(
            name in exception_name
            for name in retryable_names
        )