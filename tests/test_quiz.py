from app.schemas.learning import QuizGenerationRequest
from app.services.learning.quiz.generator import QuizGenerator
from app.services.llm.client import GeminiClient


def main():
    gemini_client = GeminiClient()
    quiz_generator = QuizGenerator(gemini_client)

    request = QuizGenerationRequest(
        topic="Python Object Oriented Programming",
        concept="Inheritance",
        number_of_questions=5,
    )

    quiz = quiz_generator.generate(request)

    print("\n========== QUIZ ==========")
    print(f"\nTopic: {quiz.topic}")

    for index, question in enumerate(quiz.questions, start=1):
        print(f"\n{index}. {question.question}")

        for option_index, option in enumerate(
            question.options,
            start=1,
        ):
            print(f"   {option_index}. {option}")

        print(f"\n   Correct Answer: {question.correct_answer}")
        print(f"   Explanation: {question.explanation}")

    print("\n==========================\n")


if __name__ == "__main__":
    main()