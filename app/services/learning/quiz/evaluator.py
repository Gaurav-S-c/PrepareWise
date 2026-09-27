from app.schemas.learning import (
    QuizEvaluation,
    QuizEvaluationRequest,
    QuizQuestionResult,
)


class QuizEvaluator:
    """Evaluate learner answers for a generated quiz."""

    def evaluate(
        self,
        request: QuizEvaluationRequest,
    ) -> QuizEvaluation:
        """Evaluate all submitted quiz answers."""

        quiz = request.quiz

        answers_by_index = {
            answer.question_index: answer.selected_answer.strip()
            for answer in request.answers
        }

        results = []
        score = 0

        for index, question in enumerate(quiz.questions):
            selected_answer = answers_by_index.get(index)

            is_correct = (
                selected_answer is not None
                and selected_answer == question.correct_answer
            )

            if is_correct:
                score += 1

            results.append(
                QuizQuestionResult(
                    question_index=index,
                    question=question.question,
                    selected_answer=selected_answer,
                    correct_answer=question.correct_answer,
                    is_correct=is_correct,
                    explanation=question.explanation,
                )
            )

        total_questions = len(quiz.questions)

        percentage = (
            (score / total_questions) * 100
            if total_questions > 0
            else 0.0
        )

        return QuizEvaluation(
            score=score,
            total_questions=total_questions,
            percentage=round(percentage, 2),
            results=results,
        )