from app.schemas.learning import QuizGenerationRequest
from app.services.learning.quiz.generator import QuizGenerator
from app.services.llm.client import GeminiClient
from app.services.llm.groq import GroqClient
from app.services.llm.router import LLMRouter


def test_real_transcript_grounded_quiz():
    """Test real Learning Mode quiz generation using transcript-only context."""

    gemini_client = GeminiClient()
    groq_client = GroqClient()

    llm_router = LLMRouter(
        gemini=gemini_client,
        groq=groq_client,
    )

    generator = QuizGenerator(llm_router)

    transcript = """
    In Python, inheritance allows a child class to reuse attributes
    and methods from a parent class.

    The parent class contains the common functionality, while the child
    class can extend or modify that functionality.

    For example, if Animal is a parent class and Dog inherits from Animal,
    Dog can use the methods defined in Animal.

    Inheritance helps reduce code duplication and supports code reuse.
    """

    request = QuizGenerationRequest(
        topic="Python Object-Oriented Programming",
        concept="Inheritance",
        context=transcript,
        source_type="transcript",
        number_of_questions=5,
    )

    quiz = generator.generate(request)

    print("\n" + "=" * 70)
    print("GENERATED TRANSCRIPT-GROUNDED QUIZ")
    print("=" * 70)

    print(f"\nTopic: {quiz.topic}")

    for index, question in enumerate(quiz.questions, start=1):
        print(f"\nQuestion {index}:")
        print(question.question)

        print("\nOptions:")
        for option in question.options:
            print(f"  - {option}")

        print(f"\nCorrect Answer: {question.correct_answer}")
        print(f"Explanation: {question.explanation}")

    print("\n" + "=" * 70)

    assert len(quiz.questions) == 5

    for question in quiz.questions:
        assert len(question.options) == 4
        assert question.correct_answer in question.options