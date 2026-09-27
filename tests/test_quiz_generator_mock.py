from app.schemas.learning import (
    Quiz,
    QuizGenerationRequest,
    QuizQuestion,
)
from app.services.learning.quiz.generator import QuizGenerator
from app.services.llm.router import LLMMode


class FakeLLMRouter:
    """Fake LLM router used to test quiz generation without API calls."""

    def __init__(self):
        self.last_prompt = None
        self.last_mode = None
        self.last_response_schema = None

    def generate_structured(
        self,
        mode,
        prompt,
        response_schema,
    ):
        self.last_mode = mode
        self.last_prompt = prompt
        self.last_response_schema = response_schema

        return Quiz(
            topic="Python Inheritance",
            questions=[
                QuizQuestion(
                    question="What is inheritance in Python?",
                    options=[
                        "A mechanism for creating a new class from an existing class",
                        "A method for deleting a class",
                        "A technique for storing variables",
                        "A way to install Python packages",
                    ],
                    correct_answer=(
                        "A mechanism for creating a new class from an existing class"
                    ),
                    explanation=(
                        "Inheritance allows a new class to derive "
                        "attributes and methods from an existing class."
                    ),
                )
            ],
        )


def test_transcript_grounded_quiz():
    """Transcript mode must include transcript context in the prompt."""

    fake_router = FakeLLMRouter()
    generator = QuizGenerator(fake_router)

    request = QuizGenerationRequest(
        topic="Python Inheritance",
        concept="Inheritance",
        context=(
            "Inheritance allows a child class to reuse attributes "
            "and methods from a parent class."
        ),
        source_type="transcript",
        number_of_questions=1,
    )

    quiz = generator.generate(request)

    assert quiz.topic == "Python Inheritance"
    assert len(quiz.questions) == 1

    assert "Inheritance allows a child class" in fake_router.last_prompt
    assert "SOURCE TYPE:" in fake_router.last_prompt
    assert "transcript" in fake_router.last_prompt

    assert fake_router.last_mode == LLMMode.LEARNING
    assert fake_router.last_response_schema == Quiz


def test_generic_quiz():
    """Generic mode must work without transcript context."""

    fake_router = FakeLLMRouter()
    generator = QuizGenerator(fake_router)

    request = QuizGenerationRequest(
        topic="Python Inheritance",
        concept="Inheritance",
        source_type="generic",
        number_of_questions=1,
    )

    quiz = generator.generate(request)

    assert quiz.topic == "Python Inheritance"
    assert len(quiz.questions) == 1

    assert "SOURCE TYPE:" in fake_router.last_prompt
    assert "generic" in fake_router.last_prompt

    assert fake_router.last_mode == LLMMode.LEARNING
    assert fake_router.last_response_schema == Quiz


def test_transcript_mode_requires_context():
    """Transcript mode must reject requests without transcript context."""

    fake_router = FakeLLMRouter()
    generator = QuizGenerator(fake_router)

    request = QuizGenerationRequest(
        topic="Python Inheritance",
        concept="Inheritance",
        source_type="transcript",
        number_of_questions=1,
    )

    try:
        generator.generate(request)
        assert False, "Expected ValueError was not raised."
    except ValueError as error:
        assert str(error) == (
            "Transcript source type requires transcript context."
        )

    assert fake_router.last_prompt is None
    assert fake_router.last_mode is None