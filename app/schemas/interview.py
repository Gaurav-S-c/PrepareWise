from typing import Literal

from pydantic import BaseModel, Field


class InterviewQuestion(BaseModel):
    """A single interview question generated for a candidate."""

    question: str
    category: Literal[
        "technical",
        "project",
        "behavioral",
        "problem_solving",
        "role_specific",
        "follow_up",
    ]
    topic: str
    difficulty: Literal["easy", "medium", "hard"]
    source: Literal["jd", "role_based"]
    based_on: str


class QuestionGenerationRequest(BaseModel):
    """Input for generating tailored interview questions."""

    job_description: str = Field(
        min_length=1,
        description=(
            "Raw job description, job post, or role information "
            "provided by the candidate."
        ),
    )
    number_of_questions: int = Field(
        default=10,
        ge=1,
        le=20,
    )


class QuestionGenerationResponse(BaseModel):
    """Structured result returned by the question generator."""

    questions: list[InterviewQuestion]


class CandidateAnswer(BaseModel):
    """A candidate's answer to an interview question."""

    question: InterviewQuestion
    transcript: str = Field(min_length=1)


class AudioFeatures(BaseModel):
    """Raw measurable features extracted from a candidate's audio."""

    duration_seconds: float = Field(ge=0)
    speech_duration_seconds: float = Field(ge=0)
    silence_duration_seconds: float = Field(ge=0)
    speech_ratio: float = Field(ge=0, le=1)

    word_count: int = Field(ge=0)
    speaking_rate_wpm: float = Field(ge=0)

    pause_count: int = Field(ge=0)
    average_pause_duration: float = Field(ge=0)
    long_pause_count: int = Field(ge=0)

    filler_count: int = Field(ge=0)
    filler_rate: float = Field(ge=0, le=1)


class AudioScores(BaseModel):
    """Derived delivery scores calculated from audio features."""

    fluency: float = Field(ge=0, le=100)
    pacing: float = Field(ge=0, le=100)
    pause_control: float = Field(ge=0, le=100)
    filler_control: float = Field(ge=0, le=100)

    delivery_score: float = Field(ge=0, le=100)


class VisionFeatures(BaseModel):
    """Raw measurable features extracted from interview video."""

    total_frames: int = Field(ge=0)
    face_detected_frames: int = Field(ge=0)
    face_presence_ratio: float = Field(ge=0, le=1)

    looking_toward_camera_frames: int = Field(ge=0)
    camera_facing_ratio: float = Field(ge=0, le=1)

    looking_away_ratio: float = Field(ge=0, le=1)
    face_missing_ratio: float = Field(ge=0, le=1)

    head_movement: float = Field(ge=0)


class VisionScores(BaseModel):
    """Derived scores calculated from measurable vision features."""

    face_presence: float = Field(ge=0, le=100)
    camera_engagement: float = Field(ge=0, le=100)
    movement_control: float = Field(ge=0, le=100)

    visual_delivery_score: float = Field(ge=0, le=100)


class DeliveryScores(BaseModel):
    """Combined delivery scores from audio and vision analysis."""

    audio_delivery_score: float = Field(
        ge=0,
        le=100,
    )

    visual_delivery_score: float = Field(
        ge=0,
        le=100,
    )

    overall_delivery_score: float = Field(
        ge=0,
        le=100,
    )


class SubstanceEvaluation(BaseModel):
    """LLM-based evaluation of the candidate's answer."""

    relevance: float = Field(ge=0, le=100)
    correctness: float = Field(ge=0, le=100)
    completeness: float = Field(ge=0, le=100)
    technical_depth: float = Field(ge=0, le=100)

    structure: float = Field(ge=0, le=100)
    evidence_examples: float = Field(ge=0, le=100)

    clarity: float = Field(ge=0, le=100)
    conciseness: float = Field(ge=0, le=100)
    repetition: float = Field(ge=0, le=100)
    tangents: float = Field(ge=0, le=100)

    strengths: list[str]
    areas_for_improvement: list[str]

    feedback: str = Field(
        description=(
            "Mandatory concise, actionable feedback explaining the "
            "candidate's most important strengths and weaknesses."
        )
    )


class AnswerEvaluation(BaseModel):
    question: InterviewQuestion
    transcript: str

    audio_features: AudioFeatures
    audio_scores: AudioScores

    vision_features: VisionFeatures
    vision_scores: VisionScores

    substance: SubstanceEvaluation

    audio_delivery_score: float = Field(ge=0, le=100)
    visual_delivery_score: float = Field(ge=0, le=100)
    overall_delivery_score: float = Field(ge=0, le=100)

    communication_score: float = Field(ge=0, le=100)
    overall_score: float = Field(ge=0, le=100)


class FollowUpRequest(BaseModel):
    """Input for generating an adaptive follow-up question."""

    question: InterviewQuestion
    transcript: str = Field(min_length=1)
    evaluation: SubstanceEvaluation


class FollowUpResponse(BaseModel):
    """Generated adaptive follow-up question."""

    question: InterviewQuestion


class InterviewFeedback(BaseModel):
    """Qualitative final feedback for a completed interview."""

    strengths: list[str]
    areas_for_improvement: list[str]
    recommendations: list[str]

    summary: str


class InterviewSummary(BaseModel):
    """Basic information about the completed interview."""

    questions_answered: int = Field(ge=0)
    follow_ups: int = Field(ge=0)


class InterviewScores(BaseModel):
    """High-level scores for the completed interview."""

    overall: float = Field(ge=0, le=100)
    substance: float = Field(ge=0, le=100)
    communication: float = Field(ge=0, le=100)
    delivery: float = Field(ge=0, le=100)


class SubstanceMetrics(BaseModel):
    """Aggregated substance metrics across the interview."""

    relevance: float = Field(ge=0, le=100)
    correctness: float = Field(ge=0, le=100)
    completeness: float = Field(ge=0, le=100)
    technical_depth: float = Field(ge=0, le=100)

    structure: float = Field(ge=0, le=100)
    evidence_examples: float = Field(ge=0, le=100)

    clarity: float = Field(ge=0, le=100)
    conciseness: float = Field(ge=0, le=100)
    repetition: float = Field(ge=0, le=100)
    tangents: float = Field(ge=0, le=100)


class InterviewSubstanceReport(BaseModel):
    """Aggregated substance performance."""

    score: float = Field(ge=0, le=100)
    metrics: SubstanceMetrics


class CommunicationMetrics(BaseModel):
    """Aggregated communication metrics across the interview."""

    structure: float = Field(ge=0, le=100)
    clarity: float = Field(ge=0, le=100)
    conciseness: float = Field(ge=0, le=100)
    repetition: float = Field(ge=0, le=100)
    tangents: float = Field(ge=0, le=100)


class InterviewCommunicationReport(BaseModel):
    """Aggregated communication performance."""

    score: float = Field(ge=0, le=100)
    metrics: CommunicationMetrics


class InterviewAudioReport(BaseModel):
    """Aggregated audio delivery performance."""

    score: float = Field(ge=0, le=100)

    metrics: AudioScores


class InterviewVisualReport(BaseModel):
    """Aggregated visual delivery performance."""

    score: float = Field(ge=0, le=100)

    metrics: VisionScores


class InterviewDeliveryReport(BaseModel):
    """Aggregated delivery performance."""

    score: float = Field(ge=0, le=100)

    audio: InterviewAudioReport
    visual: InterviewVisualReport


class InterviewReport(BaseModel):
    """Complete candidate-facing report for a finished interview."""

    interview: InterviewSummary
    scores: InterviewScores

    substance: InterviewSubstanceReport
    communication: InterviewCommunicationReport
    delivery: InterviewDeliveryReport

    answers: list[AnswerEvaluation]

    feedback: InterviewFeedback