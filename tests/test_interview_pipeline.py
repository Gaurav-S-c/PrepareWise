from pathlib import Path

from app.schemas.interview import (
    AnswerEvaluation,
    CandidateAnswer,
    FollowUpRequest,
    FollowUpResponse,
    InterviewQuestion,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)
from app.services.interview.pipeline import InterviewPipeline


class FakeQuestionGenerator:
    """Fake question generator for pipeline tests."""

    def __init__(self):
        self.called = False
        self.received_request = None

    def generate(self, request):
        self.called = True
        self.received_request = request

        return QuestionGenerationResponse(
            questions=[
                InterviewQuestion(
                    question="What is Docker?",
                    category="technical",
                    topic="Docker",
                    difficulty="easy",
                    source="jd",
                    based_on="Docker requirement",
                )
            ]
        )


class FakeAnswerEvaluator:
    """Fake answer evaluator for pipeline tests."""

    def __init__(self):
        self.called = False
        self.received_answer = None
        self.received_audio_path = None
        self.received_video_path = None

    def evaluate(
        self,
        candidate_answer,
        audio_path,
        video_path,
    ):
        self.called = True
        self.received_answer = candidate_answer
        self.received_audio_path = audio_path
        self.received_video_path = video_path

        return AnswerEvaluation(
            question=candidate_answer.question,
            transcript=candidate_answer.transcript,
            audio_features={
                "duration_seconds": 30.0,
                "speech_duration_seconds": 24.0,
                "silence_duration_seconds": 6.0,
                "speech_ratio": 0.8,
                "word_count": 80,
                "speaking_rate_wpm": 200.0,
                "pause_count": 4,
                "average_pause_duration": 0.5,
                "long_pause_count": 0,
                "filler_count": 2,
                "filler_rate": 0.025,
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
                "face_detected_frames": 95,
                "face_presence_ratio": 0.95,
                "looking_toward_camera_frames": 85,
                "camera_facing_ratio": 0.85,
                "looking_away_ratio": 0.15,
                "face_missing_ratio": 0.05,
                "head_movement": 0.03,
            },
            vision_scores={
            "face_presence": 95.0,
            "camera_engagement": 85.0,
            "movement_control": 90.0,
            "visual_delivery_score": 88.0,
            },
            substance={
                "relevance": 90.0,
                "correctness": 85.0,
                "completeness": 80.0,
                "technical_depth": 88.0,
                "structure": 90.0,
                "evidence_examples": 75.0,
                "clarity": 92.0,
                "conciseness": 85.0,
                "repetition": 95.0,
                "tangents": 90.0,
                "strengths": [
                    "Clear technical explanation",
                    "Good understanding of Docker",
                ],
                "areas_for_improvement": [
                    "Could provide a concrete example",
                    "Could explain deployment details further",
                ],
                "feedback": "Good answer.",
            },
            audio_delivery_score=85.0,
            visual_delivery_score=88.0,
            overall_delivery_score=86.0,
            communication_score=90.0,
            overall_score=87.0,
        )


class FakeFollowUpGenerator:
    """Fake follow-up generator for pipeline tests."""

    def __init__(self):
        self.called = False
        self.received_request = None

    def generate(self, request):
        self.called = True
        self.received_request = request

        return FollowUpResponse(
            question=InterviewQuestion(
                question="How would you use Docker in an ML project?",
                category="follow_up",
                topic="Docker",
                difficulty="medium",
                source="jd",
                based_on="Previous Docker question",
            )
        )


def create_question_request():
    return QuestionGenerationRequest(
        job_description="Machine Learning Intern with Docker experience.",
        number_of_questions=5,
    )


def create_candidate_answer():
    question = InterviewQuestion(
        question="What is Docker?",
        category="technical",
        topic="Docker",
        difficulty="easy",
        source="jd",
        based_on="Docker requirement",
    )

    return CandidateAnswer(
        question=question,
        transcript=(
            "Docker packages an application and its dependencies "
            "into a container."
        ),
    )


def create_follow_up_request():
    candidate_answer = create_candidate_answer()

    return FollowUpRequest(
        question=candidate_answer.question,
        transcript=candidate_answer.transcript,
        evaluation={
            "relevance": 90.0,
            "correctness": 85.0,
            "completeness": 80.0,
            "technical_depth": 88.0,
            "structure": 90.0,
            "evidence_examples": 75.0,
            "clarity": 92.0,
            "conciseness": 85.0,
            "repetition": 95.0,
            "tangents": 90.0,
            "strengths": [
                "Clear technical explanation",
                "Good understanding of Docker",
            ],
            "areas_for_improvement": [
                "Could provide a concrete example",
                "Could explain deployment details further",
            ],
            "feedback": "Good answer.",
        },
    )


def create_pipeline():
    question_generator = FakeQuestionGenerator()
    answer_evaluator = FakeAnswerEvaluator()
    follow_up_generator = FakeFollowUpGenerator()

    pipeline = InterviewPipeline(
        question_generator=question_generator,
        answer_evaluator=answer_evaluator,
        follow_up_generator=follow_up_generator,
    )

    return (
        pipeline,
        question_generator,
        answer_evaluator,
        follow_up_generator,
    )


def create_test_files(tmp_path):
    audio_path = tmp_path / "answer.m4a"
    video_path = tmp_path / "answer.mp4"

    audio_path.touch()
    video_path.touch()

    return audio_path, video_path


def test_pipeline_generates_questions():
    (
        pipeline,
        question_generator,
        _,
        _,
    ) = create_pipeline()

    request = create_question_request()

    result = pipeline.generate_questions(request)

    assert question_generator.called is True
    assert question_generator.received_request is request
    assert isinstance(
        result,
        QuestionGenerationResponse,
    )
    assert len(result.questions) == 1
    assert result.questions[0].question == "What is Docker?"


def test_pipeline_evaluates_answer(
    tmp_path,
):
    (
        pipeline,
        _,
        answer_evaluator,
        _,
    ) = create_pipeline()

    candidate_answer = create_candidate_answer()

    audio_path, video_path = create_test_files(
        tmp_path
    )

    result = pipeline.evaluate_answer(
        candidate_answer=candidate_answer,
        audio_path=audio_path,
        video_path=video_path,
    )

    assert answer_evaluator.called is True
    assert (
        answer_evaluator.received_answer
        is candidate_answer
    )
    assert (
        answer_evaluator.received_audio_path
        == Path(audio_path)
    )
    assert (
        answer_evaluator.received_video_path
        == Path(video_path)
    )

    assert isinstance(
        result,
        AnswerEvaluation,
    )
    assert result.overall_score == 87.0


def test_pipeline_generates_follow_up():
    (
        pipeline,
        _,
        _,
        follow_up_generator,
    ) = create_pipeline()

    request = create_follow_up_request()

    result = pipeline.generate_follow_up(request)

    assert follow_up_generator.called is True
    assert (
        follow_up_generator.received_request
        is request
    )

    assert isinstance(
        result,
        FollowUpResponse,
    )

    assert (
        result.question.category
        == "follow_up"
    )