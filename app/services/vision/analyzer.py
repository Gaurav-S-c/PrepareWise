from pathlib import Path

from app.schemas.interview import VisionFeatures
from app.services.vision.landmarks import FaceLandmarker


class VisionAnalyzer:
    """
    Analyze interview video and extract measurable vision features.

    The analyzer uses MediaPipe Face Landmarker to measure:
        - face presence
        - approximate camera-facing orientation
        - head movement

    The camera-facing measurement is a coarse head-orientation
    signal and should not be interpreted as precise eye tracking.
    """

    def __init__(
        self,
        landmarker: FaceLandmarker | None = None,
    ):
        self.landmarker = landmarker or FaceLandmarker()

    def analyze(
        self,
        video_path: str | Path,
    ) -> VisionFeatures:
        """Analyze one interview video."""

        path = Path(video_path)

        if not path.exists():
            raise FileNotFoundError(
                f"Video file not found: {path}"
            )

        if not path.is_file():
            raise ValueError(
                f"Video path is not a file: {path}"
            )

        result = self.landmarker.detect(path)

        face_missing_ratio = (
            1.0 - result.face_presence_ratio
        )

        return VisionFeatures(
            total_frames=result.total_frames,
            face_detected_frames=result.face_detected_frames,
            face_presence_ratio=result.face_presence_ratio,
            looking_toward_camera_frames=(
                result.looking_toward_camera_frames
            ),
            camera_facing_ratio=(
                result.looking_toward_camera_ratio
            ),
            looking_away_ratio=result.looking_away_ratio,
            face_missing_ratio=face_missing_ratio,
            head_movement=result.head_movement,
        )

    def close(self) -> None:
        """Release the underlying face landmarker."""

        self.landmarker.close()