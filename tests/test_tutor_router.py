from app.schemas.learning import (
    Concept,
    ConversationMessage,
    TutorRequest,
)
from app.services.learning.tutor.chatbot import AITutor
from app.services.llm.router import LLMMode


class FakeRouter:
    def __init__(self, response: str = "Tutor response"):
        self.response = response
        self.calls = []

    def generate(self, mode, prompt):
        self.calls.append(
            {
                "mode": mode,
                "prompt": prompt,
            }
        )

        return self.response


def test_ai_tutor_uses_learning_route():
    router = FakeRouter(
        response="Python classes are blueprints for objects."
    )

    tutor = AITutor(router)

    request = TutorRequest(
        topic="Python OOP",
        concepts=[
            Concept(
                name="Classes",
                description="Blueprints used to create objects.",
            )
        ],
        question="What is a class?",
    )

    result = tutor.answer(request)

    assert result.answer == (
        "Python classes are blueprints for objects."
    )

    assert len(router.calls) == 1

    call = router.calls[0]

    assert call["mode"] == LLMMode.LEARNING
    assert "Python OOP" in call["prompt"]
    assert "What is a class?" in call["prompt"]


def test_ai_tutor_preserves_video_and_transcript_context():
    router = FakeRouter(
        response="The video explains Python inheritance."
    )

    tutor = AITutor(router)

    request = TutorRequest(
        topic="Python OOP",
        question="What does the video say about inheritance?",
        video_title="Python OOP Tutorial",
        transcript=(
            "Inheritance allows one class to acquire "
            "properties and methods from another class."
        ),
    )

    result = tutor.answer(request)

    assert result.answer == (
        "The video explains Python inheritance."
    )

    assert len(router.calls) == 1

    prompt = router.calls[0]["prompt"]

    assert "Python OOP Tutorial" in prompt
    assert "Inheritance allows one class" in prompt
    assert "What does the video say about inheritance?" in prompt


def test_ai_tutor_preserves_conversation_history():
    router = FakeRouter(
        response="A class is a blueprint for creating objects."
    )

    tutor = AITutor(router)

    request = TutorRequest(
        topic="Python OOP",
        question="Can you explain that again?",
        conversation_history=[
            ConversationMessage(
                role="user",
                content="What is a class?",
            ),
            ConversationMessage(
                role="assistant",
                content="A class is a blueprint for objects.",
            ),
        ],
    )

    result = tutor.answer(request)

    assert result.answer == (
        "A class is a blueprint for creating objects."
    )

    assert len(router.calls) == 1

    prompt = router.calls[0]["prompt"]

    assert "What is a class?" in prompt
    assert "A class is a blueprint for objects." in prompt
    assert "Can you explain that again?" in prompt


def test_ai_tutor_rejects_empty_topic():
    router = FakeRouter()
    tutor = AITutor(router)

    request = TutorRequest(
        topic="   ",
        question="What is a class?",
    )

    try:
        tutor.answer(request)
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert str(exc) == "Topic cannot be empty."

    assert len(router.calls) == 0


def test_ai_tutor_rejects_empty_question():
    router = FakeRouter()
    tutor = AITutor(router)

    request = TutorRequest(
        topic="Python OOP",
        question="   ",
    )

    try:
        tutor.answer(request)
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert str(exc) == "Question cannot be empty."

    assert len(router.calls) == 0