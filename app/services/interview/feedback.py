from app.schemas.interview import (
    AnswerEvaluation,
    InterviewFeedback,
)
from app.services.llm.prompts.interview import (
    INTERVIEW_FEEDBACK_PROMPT,
)
from app.services.llm.router import LLMMode, LLMRouter


class InterviewFeedbackGenerator:
    """Generate final feedback from the candidate's complete interview."""

    def __init__(self, llm_router: LLMRouter):
        self.llm_router = llm_router

    def generate(
        self,
        evaluations: list[AnswerEvaluation],
    ) -> InterviewFeedback:
        """Generate final interview feedback from answer evaluations."""

        if not evaluations:
            raise ValueError(
                "At least one answer evaluation is required."
            )

        evaluation_data = []

        for index, evaluation in enumerate(
            evaluations,
            start=1,
        ):
            evaluation_data.append(
                f"""
Answer {index}:

Question:
{evaluation.question.question}

Category:
{evaluation.question.category}

Topic:
{evaluation.question.topic}

Transcript:
{evaluation.transcript}

Audio Delivery Score:
{evaluation.audio_delivery_score}

Visual Delivery Score:
{evaluation.visual_delivery_score}

Overall Delivery Score:
{evaluation.overall_delivery_score}

Communication Score:
{evaluation.communication_score}

Overall Score:
{evaluation.overall_score}

Substance:
- Relevance: {evaluation.substance.relevance}
- Correctness: {evaluation.substance.correctness}
- Completeness: {evaluation.substance.completeness}
- Technical Depth: {evaluation.substance.technical_depth}
- Structure: {evaluation.substance.structure}
- Evidence/Examples: {evaluation.substance.evidence_examples}
- Clarity: {evaluation.substance.clarity}
- Conciseness: {evaluation.substance.conciseness}
- Repetition: {evaluation.substance.repetition}
- Tangents: {evaluation.substance.tangents}

Answer Feedback:
{evaluation.substance.feedback}
"""
            )

        prompt = INTERVIEW_FEEDBACK_PROMPT.format(
            evaluations="\n".join(evaluation_data)
        )

        return self.llm_router.generate_structured(
            mode=LLMMode.INTERVIEW,
            prompt=prompt,
            response_schema=InterviewFeedback,
        )