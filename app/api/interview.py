from fastapi import APIRouter, Body

from app.schemas.interview import (
    AnswerEvaluation,
    CandidateAnswer,
    FollowUpRequest,
    FollowUpResponse,
    InterviewFeedback,
    InterviewReport,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
    SubstanceEvaluation,
)
from app.services.interview.questions import InterviewQuestionGenerator
from app.services.interview.followup import InterviewFollowUpGenerator
from app.services.interview.substance import InterviewSubstanceAnalyzer
from app.services.interview.delivery import InterviewDeliveryPipeline
from app.services.interview.evaluation import InterviewAnswerEvaluator
from app.services.interview.report import InterviewReportGenerator
from app.services.interview.feedback import InterviewFeedbackGenerator
from app.services.llm.client import GeminiClient
from app.services.llm.router import LLMRouter
from app.services.llm.groq import GroqClient


router = APIRouter()


def _create_llm_router() -> LLMRouter:
    """Create the shared LLM router for Interview Mode."""

    gemini_client = GeminiClient()
    groq_client = GroqClient()

    return LLMRouter(
        gemini=gemini_client,
        groq=groq_client,
    )


@router.post(
    "/questions",
    response_model=QuestionGenerationResponse,
    summary="Generate interview questions",
    description=(
        "Generate role-specific interview questions from a job description, "
        "job post, or role information. Questions are categorized by type "
        "and include their source and supporting requirement."
    ),
)
def generate_questions(
    request: QuestionGenerationRequest,
) -> QuestionGenerationResponse:
    """Generate tailored interview questions."""

    llm_router = _create_llm_router()

    generator = InterviewQuestionGenerator(
        llm_router=llm_router,
    )

    return generator.generate(request)


@router.post(
    "/follow-up",
    response_model=FollowUpResponse,
    summary="Generate adaptive follow-up question",
    description=(
        "Generate a context-aware follow-up question using the previous "
        "interview question, the candidate's transcript, and the substance "
        "evaluation of the previous answer."
    ),
)
def generate_follow_up(
    request: FollowUpRequest,
) -> FollowUpResponse:
    """Generate an adaptive follow-up question."""

    llm_router = _create_llm_router()

    generator = InterviewFollowUpGenerator(
        llm_router=llm_router,
    )

    return generator.generate(request)


@router.post(
    "/substance",
    response_model=SubstanceEvaluation,
    summary="Analyze answer substance",
    description=(
        "Evaluate the candidate's answer for relevance, correctness, "
        "completeness, technical depth, structure, evidence, clarity, "
        "conciseness, repetition, and tangents."
    ),
)
def analyze_substance(
    candidate_answer: CandidateAnswer,
) -> SubstanceEvaluation:
    """Analyze the substance and communication quality of an answer."""

    llm_router = _create_llm_router()

    analyzer = InterviewSubstanceAnalyzer(
        llm_router=llm_router,
    )

    return analyzer.analyze(candidate_answer)


@router.post(
    "/delivery",
    response_model=dict,
    summary="Analyze interview delivery",
    description=(
        "Analyze the candidate's audio and video delivery using measurable "
        "audio and visual features such as pacing, pauses, filler usage, "
        "face presence, camera engagement, and head movement."
    ),
)
def analyze_delivery(
    audio_path: str = Body(..., embed=True),
    video_path: str = Body(..., embed=True),
):
    """Analyze audio and visual delivery for an interview answer."""

    pipeline = InterviewDeliveryPipeline()

    result = pipeline.analyze(
        audio_path=audio_path,
        video_path=video_path,
    )

    return {
        "audio_features": result.audio_features,
        "audio_scores": result.audio_scores,
        "vision_features": result.vision_features,
        "vision_scores": result.vision_scores,
        "delivery_scores": result.delivery_scores,
    }


@router.post(
    "/evaluate",
    response_model=AnswerEvaluation,
    summary="Evaluate interview answer",
    description=(
        "Evaluate one interview answer using its transcript together with "
        "audio and video delivery analysis. Returns substance, delivery, "
        "communication, and overall scores."
    ),
)
def evaluate_answer(
    candidate_answer: CandidateAnswer,
    audio_path: str = Body(..., embed=True),
    video_path: str = Body(..., embed=True),
) -> AnswerEvaluation:
    """Evaluate a complete candidate answer."""

    llm_router = _create_llm_router()

    substance_analyzer = InterviewSubstanceAnalyzer(
        llm_router=llm_router,
    )

    delivery_pipeline = InterviewDeliveryPipeline()

    evaluator = InterviewAnswerEvaluator(
        delivery_pipeline=delivery_pipeline,
        substance_analyzer=substance_analyzer,
    )

    return evaluator.evaluate(
        candidate_answer=candidate_answer,
        audio_path=audio_path,
        video_path=video_path,
    )


@router.post(
    "/report",
    response_model=InterviewReport,
    summary="Generate final interview report",
    description=(
        "Generate the complete candidate-facing report from completed "
        "answer evaluations. The report aggregates substance, "
        "communication, audio delivery, visual delivery, and overall "
        "performance across the interview."
    ),
)
def generate_report(
    evaluations: list[AnswerEvaluation],
) -> InterviewReport:
    """Generate the final report for a completed interview."""

    llm_router = _create_llm_router()

    feedback_generator = InterviewFeedbackGenerator(
        llm_router=llm_router,
    )

    report_generator = InterviewReportGenerator(
        feedback_generator=feedback_generator,
    )

    return report_generator.generate(
        evaluations=evaluations,
    )


@router.post(
    "/feedback",
    response_model=InterviewFeedback,
    summary="Generate final interview feedback",
    description=(
        "Generate qualitative final feedback from completed interview "
        "evaluations, including strengths, areas for improvement, "
        "recommendations, and an overall summary."
    ),
)
def generate_feedback(
    evaluations: list[AnswerEvaluation],
) -> InterviewFeedback:
    """Generate qualitative feedback for a completed interview."""

    llm_router = _create_llm_router()

    feedback_generator = InterviewFeedbackGenerator(
        llm_router=llm_router,
    )

    return feedback_generator.generate(
        evaluations=evaluations,
    )