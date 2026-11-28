from app.schemas.interview import (
    AudioFeatures,
    AudioScores,
    VisionFeatures,
    VisionScores,
)
from app.services.interview.delivery import (
    InterviewDeliveryPipeline,
)


class FakeAudioAnalyzer:
    def analyze(self, audio_path,transcription=None):
        return AudioFeatures(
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


class FakeAudioScorer:
    def score(self, features):
        return AudioScores(
            fluency=100.0,
            pacing=60.0,
            pause_control=90.0,
            filler_control=90.0,
            delivery_score=85.0,
        )


class FakeVisionAnalyzer:
    def analyze(self, video_path):
        return VisionFeatures(
            total_frames=100,
            face_detected_frames=95,
            face_presence_ratio=0.95,
            looking_toward_camera_frames=85,
            camera_facing_ratio=0.85,
            looking_away_ratio=0.15,
            face_missing_ratio=0.05,
            head_movement=0.03,
        )

    def close(self):
        pass


class FakeVisionScorer:
    def score(self, features):
        return VisionScores(
            face_presence=100.0,
            camera_engagement=90.0,
            movement_control=75.0,
            visual_delivery_score=88.33,
        )


def create_pipeline():
    return InterviewDeliveryPipeline(
        audio_analyzer=FakeAudioAnalyzer(),
        audio_scorer=FakeAudioScorer(),
        vision_analyzer=FakeVisionAnalyzer(),
        vision_scorer=FakeVisionScorer(),
    )


def create_test_files(tmp_path):
    audio_path = tmp_path / "audio.m4a"
    video_path = tmp_path / "video.mp4"

    audio_path.touch()
    video_path.touch()

    return audio_path, video_path


def test_delivery_pipeline_combines_audio_and_vision(
    tmp_path,
):
    pipeline = create_pipeline()
    audio_path, video_path = create_test_files(tmp_path)

    result = pipeline.analyze(
        audio_path,
        video_path,
    )

    assert result.audio_scores.delivery_score == 85.0
    assert (
        result.vision_scores.visual_delivery_score
        == 88.33
    )


def test_delivery_pipeline_calculates_overall_score(
    tmp_path,
):
    pipeline = create_pipeline()
    audio_path, video_path = create_test_files(tmp_path)

    result = pipeline.analyze(
        audio_path,
        video_path,
    )

    expected = (85.0 + 88.33) / 2

    assert (
        result.delivery_scores.overall_delivery_score
        == expected
    )


def test_delivery_pipeline_preserves_raw_features(
    tmp_path,
):
    pipeline = create_pipeline()
    audio_path, video_path = create_test_files(tmp_path)

    result = pipeline.analyze(
        audio_path,
        video_path,
    )

    assert result.audio_features.word_count == 80
    assert (
        result.vision_features.face_detected_frames
        == 95
    )


def test_delivery_pipeline_returns_all_score_sections(
    tmp_path,
):
    pipeline = create_pipeline()
    audio_path, video_path = create_test_files(tmp_path)

    result = pipeline.analyze(
        audio_path,
        video_path,
    )

    data = result.model_dump()

    assert "audio_features" in data
    assert "audio_scores" in data
    assert "vision_features" in data
    assert "vision_scores" in data
    assert "delivery_scores" in data