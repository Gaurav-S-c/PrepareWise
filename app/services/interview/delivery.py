from pathlib import Path
from app.services.transcription.whisper import TranscriptionResult

from app.schemas.interview import (
    AudioFeatures,
    AudioScores,
    DeliveryScores,
    VisionFeatures,
    VisionScores,
)
from app.services.audio.analyzer import AudioAnalyzer
from app.services.audio.scoring import AudioScorer
from app.services.vision.analyzer import VisionAnalyzer
from app.services.vision.scoring import VisionScorer


class DeliveryAnalysisResult:
    """
    Combined result of audio and visual delivery analysis.

    This keeps raw features and derived scores separate so that
    the application can use either level of information.
    """

    def __init__(
        self,
        audio_features: AudioFeatures,
        audio_scores: AudioScores,
        vision_features: VisionFeatures,
        vision_scores: VisionScores,
        delivery_scores: DeliveryScores,
    ):
        self.audio_features = audio_features
        self.audio_scores = audio_scores
        self.vision_features = vision_features
        self.vision_scores = vision_scores
        self.delivery_scores = delivery_scores

    def model_dump(self) -> dict:
        """Return the complete delivery result as a dictionary."""

        return {
            "audio_features": self.audio_features.model_dump(),
            "audio_scores": self.audio_scores.model_dump(),
            "vision_features": self.vision_features.model_dump(),
            "vision_scores": self.vision_scores.model_dump(),
            "delivery_scores": self.delivery_scores.model_dump(),
        }


class InterviewDeliveryPipeline:
    """
    Orchestrate audio and visual delivery analysis.

    Audio:
        AudioAnalyzer -> AudioFeatures -> AudioScorer

    Vision:
        VisionAnalyzer -> VisionFeatures -> VisionScorer

    The pipeline is independent of FastAPI and can therefore be
    tested locally before being exposed through an API endpoint.
    """

    def __init__(
        self,
        audio_analyzer: AudioAnalyzer | None = None,
        audio_scorer: AudioScorer | None = None,
        vision_analyzer: VisionAnalyzer | None = None,
        vision_scorer: VisionScorer | None = None,
    ):
        self.audio_analyzer = (
            audio_analyzer or AudioAnalyzer()
        )
        self.audio_scorer = (
            audio_scorer or AudioScorer()
        )
        self.vision_analyzer = (
            vision_analyzer or VisionAnalyzer()
        )
        self.vision_scorer = (
            vision_scorer or VisionScorer()
        )

    def analyze(
        self,
        audio_path: str | Path,
        video_path: str | Path,
        transcription: TranscriptionResult | None = None,
    ) -> DeliveryAnalysisResult:
        """
        Analyze one interview response using audio and video.

        Args:
            audio_path: Path to the candidate's audio recording.
            video_path: Path to the candidate's video recording.

        Returns:
            Combined audio, vision, and delivery scores.
        """

        audio_path = Path(audio_path)
        video_path = Path(video_path)

        if not audio_path.exists():
            raise FileNotFoundError(
                f"Audio file not found: {audio_path}"
            )

        if not audio_path.is_file():
            raise ValueError(
                f"Audio path is not a file: {audio_path}"
            )

        if not video_path.exists():
            raise FileNotFoundError(
                f"Video file not found: {video_path}"
            )

        if not video_path.is_file():
            raise ValueError(
                f"Video path is not a file: {video_path}"
            )

        # -------------------------
        # Audio analysis
        # -------------------------

        audio_features = self.audio_analyzer.analyze(
            audio_path,
            transcription=transcription,
        )

        audio_scores = self.audio_scorer.score(
            audio_features
        )

        # -------------------------
        # Vision analysis
        # -------------------------

        vision_features = self.vision_analyzer.analyze(
            video_path
        )

        vision_scores = self.vision_scorer.score(
            vision_features
        )

        # -------------------------
        # Combined delivery score
        # -------------------------

        overall_delivery_score = (
            audio_scores.delivery_score
            + vision_scores.visual_delivery_score
        ) / 2

        delivery_scores = DeliveryScores(
            audio_delivery_score=(
                audio_scores.delivery_score
            ),
            visual_delivery_score=(
                vision_scores.visual_delivery_score
            ),
            overall_delivery_score=overall_delivery_score,
        )

        return DeliveryAnalysisResult(
            audio_features=audio_features,
            audio_scores=audio_scores,
            vision_features=vision_features,
            vision_scores=vision_scores,
            delivery_scores=delivery_scores,
        )

    def close(self) -> None:
        """Release resources used by the delivery pipeline."""

        self.vision_analyzer.close()