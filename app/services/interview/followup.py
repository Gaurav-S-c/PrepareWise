from app.schemas.interview import (
    FollowUpRequest,
    FollowUpResponse,
)
from app.services.llm.prompts.interview import (
    FOLLOW_UP_QUESTION_PROMPT,
)
from app.services.llm.router import LLMMode, LLMRouter


class InterviewFollowUpGenerator:
    """Generate adaptive follow-up questions from a candidate's answer."""

    def __init__(self, llm_router: LLMRouter):
        self.llm_router = llm_router

    def generate(
        self,
        request: FollowUpRequest,
    ) -> FollowUpResponse:
        """Generate a follow-up question based on the previous answer."""

        transcript = request.transcript.strip()

        if not transcript:
            raise ValueError(
                "Candidate answer transcript cannot be empty."
            )

        question = request.question
        evaluation = request.evaluation

        prompt = FOLLOW_UP_QUESTION_PROMPT.format(
            question=question.question,
            category=question.category,
            topic=question.topic,
            difficulty=question.difficulty,
            transcript=transcript,
            relevance=evaluation.relevance,
            correctness=evaluation.correctness,
            completeness=evaluation.completeness,
            technical_depth=evaluation.technical_depth,
            structure=evaluation.structure,
            evidence_examples=evaluation.evidence_examples,
            clarity=evaluation.clarity,
            conciseness=evaluation.conciseness,
            repetition=evaluation.repetition,
            tangents=evaluation.tangents,
            feedback=evaluation.feedback,
        )

        return self.llm_router.generate_structured(
            mode=LLMMode.INTERVIEW,
            prompt=prompt,
            response_schema=FollowUpResponse,
        )