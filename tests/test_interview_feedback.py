from unittest.mock import Mock

import pytest

from app.schemas.interview import (
    AnswerEvaluation,
    InterviewFeedback,
    InterviewQuestion,
    SubstanceEvaluation,
)
from app.services.interview.feedback import (
    InterviewFeedbackGenerator,
)
from app.services.llm.router import LLMRouter


def make_question() -> InterviewQuestion:
    return InterviewQuestion(
        question="Explain how you would deploy a machine learning model.",
        category="technical",
        topic="model deployment",
        difficulty="medium",
        source="jd",
        based_on="Machine learning deployment requirement",
    )


def make_evaluation(
    overall_score: float = 80.0,
) -> AnswerEvaluation:
    substance = SubstanceEvaluation(
        relevance=85.0,
        correctness=80.0,
        completeness=75.0,
        technical_depth=80.0,
        structure=85.0,
        evidence_examples=75.0,
        clarity=85.0,
        conciseness=80.0,
        repetition=90.0,
        tangents=90.0,
        strengths=[
            "Clear technical explanation",
            "Good understanding of deployment concepts",
        ],
        areas_for_improvement=[
            "Provide more concrete examples",
            "Add more technical depth",
        ],
        feedback="Good answer with room for more deployment detail.",
    )

    return AnswerEvaluation(
        question=make_question(),
        transcript=(
            "I would containerize the model using Docker and "
            "deploy it through a suitable cloud service."
        ),
        audio_features={
        "duration_seconds": 30.0,
        "speech_duration_seconds": 24.0,
        "silence_duration_seconds": 6.0,
        "speech_ratio": 0.8,
        "word_count": 70,
        "speaking_rate_wpm": 175.0,
        "pause_count": 3,
        "average_pause_duration": 0.5,
        "long_pause_count": 0,
        "filler_count": 1,
        "filler_rate": 0.014,
        },

        audio_scores={
        "fluency": 90.0,
        "pacing": 85.0,
        "pause_control": 90.0,
        "filler_control": 95.0,
        "delivery_score": 85.0,
        },

        vision_features={
        "total_frames": 100,
        "face_detected_frames": 98,
        "face_presence_ratio": 0.98,
        "looking_toward_camera_frames": 90,
        "camera_facing_ratio": 0.918,
        "looking_away_ratio": 0.082,
        "face_missing_ratio": 0.02,
        "head_movement": 0.01,
        },

        vision_scores={
        "face_presence": 98.0,
        "camera_engagement": 91.8,
        "movement_control": 90.0,
        "visual_delivery_score": 88.33,
        },
        substance=substance,
        audio_delivery_score=85.0,
        visual_delivery_score=88.33,
        overall_delivery_score=86.665,
        communication_score=83.0,
        overall_score=overall_score,
    )


def make_feedback():
    return {
        "strengths": [
            "Clear technical explanations",
            "Good answer structure",
        ],
        "areas_for_improvement": [
            "Provide more concrete examples",
            "Add more technical depth",
        ],
        "recommendations": [
            "Use specific project examples when answering technical questions.",
            "Explain deployment decisions in greater detail.",
        ],
        "summary": (
            "The candidate demonstrated a solid technical foundation "
            "with opportunities to improve depth and examples."
        ),
    }


def test_generates_final_feedback():
    router = Mock(spec=LLMRouter)

    router.generate_structured.return_value = (
        InterviewFeedback(**make_feedback())
    )

    generator = InterviewFeedbackGenerator(router)

    result = generator.generate(
        [make_evaluation(), make_evaluation(75.0)]
    )

    assert len(result.strengths) == 2
    assert len(result.areas_for_improvement) == 2
    assert len(result.recommendations) == 2
    assert result.summary


def test_uses_interview_llm_route():
    router = Mock(spec=LLMRouter)

    router.generate_structured.return_value = (
        InterviewFeedback(**make_feedback())
    )

    generator = InterviewFeedbackGenerator(router)

    evaluations = [
        make_evaluation(),
        make_evaluation(75.0),
    ]

    generator.generate(evaluations)

    router.generate_structured.assert_called_once()

    call = router.generate_structured.call_args

    assert call.kwargs["mode"].value == "interview"
    assert "Explain how you would deploy" in call.kwargs["prompt"]


def test_rejects_empty_evaluations():
    router = Mock(spec=LLMRouter)

    generator = InterviewFeedbackGenerator(router)

    with pytest.raises(
        ValueError,
        match="At least one answer evaluation is required",
    ):
        generator.generate([])

    router.generate_structured.assert_not_called()