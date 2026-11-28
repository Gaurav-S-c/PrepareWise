from app.schemas.interview import (
    AudioFeatures,
    AudioScores,
    CandidateAnswer,
    DeliveryScores,
    InterviewQuestion,
    SubstanceEvaluation,
    VisionFeatures,
    VisionScores,
)
from app.services.interview.evaluation import (
    InterviewAnswerEvaluator,
)


class FakeDeliveryResult:
    """Fake delivery result for unit testing."""

    def __init__(self):
        self.audio_features = AudioFeatures(
            duration_seconds=30.0,
            speech_duration_seconds=24.0,
            silence_duration_seconds=6.0,
            speech_ratio=0.8,
            word_count=80,
            speaking_rate_wpm=200.0,
            pause_count=4,
            average_pause_duration=0.5,
            long_pause_count=0,
            filler_count=2,
            filler_rate=0.025,
        )

        self.audio_scores = AudioScores(
            fluency=100.0,
            pacing=60.0,
            pause_control=90.0,
            filler_control=90.0,
            delivery_score=85.0,
        )

        self.vision_features = VisionFeatures(
            total_frames=100,
            face_detected_frames=95,
            face_presence_ratio=0.95,
            looking_toward_camera_frames=85,
            camera_facing_ratio=0.85,
            looking_away_ratio=0.15,
            face_missing_ratio=0.05,
            head_movement=0.03,
        )

        self.vision_scores = VisionScores(
            face_presence=100.0,
            camera_engagement=90.0,
            movement_control=75.0,
            visual_delivery_score=88.33,
        )

        self.delivery_scores = DeliveryScores(
            audio_delivery_score=85.0,
            visual_delivery_score=88.33,
            overall_delivery_score=86.665,
        )


class FakeDeliveryPipeline:
    """Fake delivery pipeline for unit testing."""

    def __init__(self):
        self.called = False

    def analyze(
        self,
        audio_path,
        video_path,
         transcription=None,
    ):
        self.called = True
        return FakeDeliveryResult()


class FakeSubstanceAnalyzer:
    """Fake substance analyzer for unit testing."""

    def __init__(self):
        self.called = False
        self.received_answer = None

    def analyze(self, candidate_answer):
        self.called = True
        self.received_answer = candidate_answer

        return SubstanceEvaluation(
            relevance=90.0,
            correctness=85.0,
            completeness=80.0,
            technical_depth=88.0,
            structure=90.0,
            evidence_examples=75.0,
            clarity=92.0,
            conciseness=85.0,
            repetition=95.0,
            tangents=90.0,
            strengths=[
                "Clear technical reasoning",
                "Good understanding of Docker deployment",
            ],
            areas_for_improvement=[
                "Could provide more concrete deployment examples",
                "Could explain implementation details further",
            ],
            feedback="Good answer with clear technical reasoning.",
        )


def create_candidate_answer():
    question = InterviewQuestion(
        question=(
            "Explain how Docker helps deploy "
            "machine learning applications."
        ),
        category="technical",
        topic="Docker",
        difficulty="medium",
        source="jd",
        based_on="Docker deployment requirement",
    )

    return CandidateAnswer(
        question=question,
        transcript=(
            "Docker packages the application and its dependencies "
            "into a container so the machine learning application "
            "can run consistently across environments."
        ),
    )


def create_evaluator():
    delivery_pipeline = FakeDeliveryPipeline()
    substance_analyzer = FakeSubstanceAnalyzer()

    evaluator = InterviewAnswerEvaluator(
        delivery_pipeline=delivery_pipeline,
        substance_analyzer=substance_analyzer,
    )

    return (
        evaluator,
        delivery_pipeline,
        substance_analyzer,
    )


def create_test_files(tmp_path):
    audio_path = tmp_path / "audio.m4a"
    video_path = tmp_path / "video.mp4"

    audio_path.touch()
    video_path.touch()

    return audio_path, video_path


def test_answer_evaluator_calls_delivery_and_substance(
    tmp_path,
):
    evaluator, delivery, substance = create_evaluator()

    candidate_answer = create_candidate_answer()

    audio_path, video_path = create_test_files(
        tmp_path
    )

    result = evaluator.evaluate(
        candidate_answer=candidate_answer,
        audio_path=audio_path,
        video_path=video_path,
    )

    assert delivery.called is True
    assert substance.called is True
    assert substance.received_answer is candidate_answer

    assert result.substance.relevance == 90.0
    assert result.audio_delivery_score == 85.0
    assert result.visual_delivery_score == 88.33
    assert result.overall_delivery_score == 86.665


def test_answer_evaluator_preserves_question_and_transcript(
    tmp_path,
):
    evaluator, _, _ = create_evaluator()

    candidate_answer = create_candidate_answer()

    audio_path, video_path = create_test_files(
        tmp_path
    )

    result = evaluator.evaluate(
        candidate_answer=candidate_answer,
        audio_path=audio_path,
        video_path=video_path,
    )

    assert result.question == candidate_answer.question
    assert result.transcript == candidate_answer.transcript


def test_answer_evaluator_calculates_communication_score(
    tmp_path,
):
    evaluator, _, _ = create_evaluator()

    candidate_answer = create_candidate_answer()

    audio_path, video_path = create_test_files(
        tmp_path
    )

    result = evaluator.evaluate(
        candidate_answer=candidate_answer,
        audio_path=audio_path,
        video_path=video_path,
    )

    expected = (
        86.665
        + 90.0
        + 92.0
        + 85.0
        + 95.0
        + 90.0
    ) / 6

    assert (
        result.communication_score
        == expected
    )


def test_answer_evaluator_calculates_overall_score(
    tmp_path,
):
    evaluator, _, _ = create_evaluator()

    candidate_answer = create_candidate_answer()

    audio_path, video_path = create_test_files(
        tmp_path
    )

    result = evaluator.evaluate(
        candidate_answer=candidate_answer,
        audio_path=audio_path,
        video_path=video_path,
    )

    expected = (
        86.665
        + 90.0
        + 85.0
        + 80.0
        + 88.0
    ) / 5

    assert result.overall_score == expected


def test_answer_evaluator_preserves_delivery_features(
    tmp_path,
):
    evaluator, _, _ = create_evaluator()

    candidate_answer = create_candidate_answer()

    audio_path, video_path = create_test_files(
        tmp_path
    )

    result = evaluator.evaluate(
        candidate_answer=candidate_answer,
        audio_path=audio_path,
        video_path=video_path,
    )

    assert result.audio_features.word_count == 80

    assert (
        result.vision_features.face_detected_frames
        == 95
    )


def test_answer_evaluator_rejects_missing_audio(
    tmp_path,
):
    evaluator, _, _ = create_evaluator()

    candidate_answer = create_candidate_answer()

    video_path = tmp_path / "video.mp4"
    video_path.touch()

    missing_audio = tmp_path / "missing.m4a"

    try:
        evaluator.evaluate(
            candidate_answer=candidate_answer,
            audio_path=missing_audio,
            video_path=video_path,
        )
        assert False, "Expected FileNotFoundError"
    except FileNotFoundError as exc:
        assert "Audio file not found" in str(exc)


def test_answer_evaluator_rejects_missing_video(
    tmp_path,
):
    evaluator, _, _ = create_evaluator()

    candidate_answer = create_candidate_answer()

    audio_path = tmp_path / "audio.m4a"
    audio_path.touch()

    missing_video = tmp_path / "missing.mp4"

    try:
        evaluator.evaluate(
            candidate_answer=candidate_answer,
            audio_path=audio_path,
            video_path=missing_video,
        )
        assert False, "Expected FileNotFoundError"
    except FileNotFoundError as exc:
        assert "Video file not found" in str(exc)