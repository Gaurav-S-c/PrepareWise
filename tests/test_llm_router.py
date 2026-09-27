from pydantic import BaseModel

import pytest

from app.services.llm.base import LLMProvider
from app.services.llm.router import (
    LLMMode,
    LLMProviderError,
    LLMRouter,
)

class RouterResponse(BaseModel):
    answer: str


class FakeProvider(LLMProvider):
    def __init__(
        self,
        name: str,
        response: str = "success",
        error: Exception | None = None,
        structured_response: BaseModel | None = None,
        structured_error: Exception | None = None,
    ):
        self.name = name
        self.response = response
        self.error = error
        self.structured_response = structured_response
        self.structured_error = structured_error
        self.generate_calls = 0
        self.structured_calls = 0

    def generate(self, prompt: str) -> str:
        self.generate_calls += 1

        if self.error:
            raise self.error

        return self.response

    def generate_structured(
        self,
        prompt: str,
        response_schema,
    ):
        self.structured_calls += 1

        if self.structured_error:
            raise self.structured_error

        if self.structured_response:
            return self.structured_response

        return response_schema(answer="structured success")


class RetryableError(Exception):
    status_code = 503


class RateLimitError(Exception):
    status_code = 429


class NonRetryableError(Exception):
    status_code = 400


def create_router(gemini, groq):
    return LLMRouter(
        gemini=gemini,
        groq=groq,
    )


def test_learning_prefers_gemini():
    gemini = FakeProvider(
        name="Gemini",
        response="Gemini response",
    )

    groq = FakeProvider(
        name="Groq",
        response="Groq response",
    )

    router = create_router(gemini, groq)

    result = router.generate(
        LLMMode.LEARNING,
        "Explain Python classes.",
    )

    assert result == "Gemini response"
    assert gemini.generate_calls == 1
    assert groq.generate_calls == 0


def test_learning_falls_back_to_groq_on_retryable_error():
    gemini = FakeProvider(
        name="Gemini",
        error=RetryableError("Gemini temporarily unavailable"),
    )

    groq = FakeProvider(
        name="Groq",
        response="Groq fallback response",
    )

    router = create_router(gemini, groq)

    result = router.generate(
        LLMMode.LEARNING,
        "Explain Python classes.",
    )

    assert result == "Groq fallback response"
    assert gemini.generate_calls == 1
    assert groq.generate_calls == 1


def test_interview_prefers_groq():
    gemini = FakeProvider(
        name="Gemini",
        response="Gemini response",
    )

    groq = FakeProvider(
        name="Groq",
        response="Groq response",
    )

    router = create_router(gemini, groq)

    result = router.generate(
        LLMMode.INTERVIEW,
        "Generate an interview question.",
    )

    assert result == "Groq response"
    assert groq.generate_calls == 1
    assert gemini.generate_calls == 0


def test_interview_falls_back_to_gemini_on_retryable_error():
    gemini = FakeProvider(
        name="Gemini",
        response="Gemini fallback response",
    )

    groq = FakeProvider(
        name="Groq",
        error=RetryableError("Groq temporarily unavailable"),
    )

    router = create_router(gemini, groq)

    result = router.generate(
        LLMMode.INTERVIEW,
        "Generate an interview question.",
    )

    assert result == "Gemini fallback response"
    assert groq.generate_calls == 1
    assert gemini.generate_calls == 1


def test_non_retryable_error_does_not_fallback():
    gemini = FakeProvider(
        name="Gemini",
        error=NonRetryableError("Invalid request"),
    )

    groq = FakeProvider(
        name="Groq",
        response="Groq response",
    )

    router = create_router(gemini, groq)

    with pytest.raises(NonRetryableError):
        router.generate(
            LLMMode.LEARNING,
            "Explain Python classes.",
        )

    assert gemini.generate_calls == 1
    assert groq.generate_calls == 0


def test_rate_limit_error_triggers_fallback():
    gemini = FakeProvider(
        name="Gemini",
        error=RateLimitError("Rate limit reached"),
    )

    groq = FakeProvider(
        name="Groq",
        response="Groq response after rate limit",
    )

    router = create_router(gemini, groq)

    result = router.generate(
        LLMMode.LEARNING,
        "Explain Python classes.",
    )

    assert result == "Groq response after rate limit"
    assert gemini.generate_calls == 1
    assert groq.generate_calls == 1


def test_structured_output_uses_learning_route():
    gemini = FakeProvider(
        name="Gemini",
        structured_response=RouterResponse(
            answer="Gemini structured response"
        ),
    )

    groq = FakeProvider(
        name="Groq",
        structured_response=RouterResponse(
            answer="Groq structured response"
        ),
    )

    router = create_router(gemini, groq)

    result = router.generate_structured(
        LLMMode.LEARNING,
        "Return a structured answer.",
        RouterResponse,
    )

    assert isinstance(result, RouterResponse)
    assert result.answer == "Gemini structured response"

    assert gemini.structured_calls == 1
    assert groq.structured_calls == 0


def test_structured_output_falls_back():
    gemini = FakeProvider(
        name="Gemini",
        structured_error=RetryableError(
            "Gemini structured request failed"
        ),
    )

    groq = FakeProvider(
        name="Groq",
        structured_response=RouterResponse(
            answer="Groq structured fallback"
        ),
    )

    router = create_router(gemini, groq)

    result = router.generate_structured(
        LLMMode.LEARNING,
        "Return a structured answer.",
        RouterResponse,
    )

    assert isinstance(result, RouterResponse)
    assert result.answer == "Groq structured fallback"

    assert gemini.structured_calls == 1
    assert groq.structured_calls == 1


def test_all_providers_failed():
    gemini = FakeProvider(
        name="Gemini",
        error=RetryableError("Gemini unavailable"),
    )

    groq = FakeProvider(
        name="Groq",
        error=RetryableError("Groq unavailable"),
    )

    router = create_router(gemini, groq)

    with pytest.raises(LLMProviderError) as exc_info:
        router.generate(
            LLMMode.LEARNING,
            "Explain Python classes.",
        )

    error_message = str(exc_info.value)

    assert "All LLM providers failed" in error_message
    assert "Gemini" in error_message
    assert "Groq" in error_message

    assert gemini.generate_calls == 1
    assert groq.generate_calls == 1


def test_empty_prompt_is_rejected():
    gemini = FakeProvider(name="Gemini")
    groq = FakeProvider(name="Groq")

    router = create_router(gemini, groq)

    with pytest.raises(ValueError, match="Prompt cannot be empty"):
        router.generate(
            LLMMode.LEARNING,
            "   ",
        )

    assert gemini.generate_calls == 0
    assert groq.generate_calls == 0