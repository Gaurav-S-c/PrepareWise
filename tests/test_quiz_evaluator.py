from app.schemas.learning import (
    Quiz,
    QuizAnswer,
    QuizEvaluationRequest,
    QuizQuestion,
)
from app.services.learning.quiz.evaluator import QuizEvaluator


def main():
    quiz = Quiz(
        topic="Python Object Oriented Programming - Inheritance",
        questions=[
            QuizQuestion(
                question="What is inheritance?",
                options=[
                    "A mechanism for code reuse",
                    "A database operation",
                    "A package manager",
                    "A type of loop",
                ],
                correct_answer="A mechanism for code reuse",
                explanation=(
                    "Inheritance allows a child class to reuse "
                    "attributes and methods from a parent class."
                ),
            ),
            QuizQuestion(
                question="Which keyword is commonly used to access "
                          "parent-class functionality?",
                options=[
                    "this",
                    "super",
                    "parent",
                    "base",
                ],
                correct_answer="super",
                explanation=(
                    "Python's super() function can be used to access "
                    "methods from a parent class."
                ),
            ),
            QuizQuestion(
                question="Which concept allows a child class to "
                          "provide its own implementation of a method?",
                options=[
                    "Inheritance",
                    "Method overriding",
                    "Compilation",
                    "Iteration",
                ],
                correct_answer="Method overriding",
                explanation=(
                    "Method overriding occurs when a subclass provides "
                    "its own implementation of an inherited method."
                ),
            ),
        ],
    )

    answers = [
        QuizAnswer(
            question_index=0,
            selected_answer="A mechanism for code reuse",
        ),
        QuizAnswer(
            question_index=1,
            selected_answer="super",
        ),
        QuizAnswer(
            question_index=2,
            selected_answer="Inheritance",
        ),
    ]

    request = QuizEvaluationRequest(
        quiz=quiz,
        answers=answers,
    )

    evaluator = QuizEvaluator()

    result = evaluator.evaluate(request)

    print("\n========== QUIZ EVALUATION ==========")

    print(f"\nScore: {result.score}/{result.total_questions}")
    print(f"Percentage: {result.percentage}%")

    for item in result.results:
        print(f"\nQuestion {item.question_index + 1}:")
        print(f"Question: {item.question}")
        print(f"Your Answer: {item.selected_answer}")
        print(f"Correct Answer: {item.correct_answer}")
        print(f"Correct: {item.is_correct}")
        print(f"Explanation: {item.explanation}")

    print("\n=====================================")


if __name__ == "__main__":
    main()