from pathlib import Path

from app.schemas.interview import (
    AnswerEvaluation,
    CandidateAnswer,
    FollowUpRequest,
    FollowUpResponse,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)
from app.services.interview.evaluation import (
    InterviewAnswerEvaluator,
)
from app.services.interview.followup import (
    InterviewFollowUpGenerator,
)
from app.services.interview.questions import (
    InterviewQuestionGenerator,
)


class InterviewPipeline:
    """
    Orchestrate the core Interview Mode operations.

    The pipeline is intentionally stateless.

    Node/Express and Supabase remain responsible for:
        - interview session state
        - question history
        - candidate answers
        - persistence

    This service is responsible for:
        - question generation
        - answer evaluation
        - adaptive follow-up generation
    """

    def __init__(
        self,
        question_generator: InterviewQuestionGenerator,
        answer_evaluator: InterviewAnswerEvaluator,
        follow_up_generator: InterviewFollowUpGenerator,
    ):
        self.question_generator = question_generator
        self.answer_evaluator = answer_evaluator
        self.follow_up_generator = follow_up_generator

    def generate_questions(
        self,
        request: QuestionGenerationRequest,
    ) -> QuestionGenerationResponse:
        """Generate interview questions from job information."""

        return self.question_generator.generate(
            request
        )

    def evaluate_answer(
        self,
        candidate_answer: CandidateAnswer,
        audio_path: str | Path,
        video_path: str | Path,
    ) -> AnswerEvaluation:
        """Evaluate one candidate answer."""

        return self.answer_evaluator.evaluate(
            candidate_answer=candidate_answer,
            audio_path=audio_path,
            video_path=video_path,
        )

    def generate_follow_up(
        self,
        request: FollowUpRequest,
    ) -> FollowUpResponse:
        """Generate an adaptive follow-up question."""

        return self.follow_up_generator.generate(
            request
        )