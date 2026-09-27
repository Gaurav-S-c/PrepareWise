from dataclasses import dataclass
from pathlib import Path

import cv2
import mediapipe as mp


MODEL_PATH = Path("data/models/face_detector.tflite")


@dataclass
class FaceDetectionResult:
    """Frame-level face detection measurements."""

    total_frames: int
    face_detected_frames: int
    face_presence_ratio: float


class FaceDetector:
    """
    Detect faces in sampled video frames using MediaPipe Tasks.

    The detector only measures whether a face is present.
    It does not infer emotion, confidence, or identity.
    """

    def __init__(
        self,
        model_path: str | Path = MODEL_PATH,
        sample_every_n_frames: int = 5,
    ):
        if sample_every_n_frames < 1:
            raise ValueError(
                "sample_every_n_frames must be at least 1."
            )

        model_path = Path(model_path)

        if not model_path.exists():
            raise FileNotFoundError(
                f"Face detector model not found: {model_path}"
            )

        self.sample_every_n_frames = sample_every_n_frames

        base_options = mp.tasks.BaseOptions(
            model_asset_path=str(model_path)
        )

        options = mp.tasks.vision.FaceDetectorOptions(
            base_options=base_options,
            running_mode=mp.tasks.vision.RunningMode.VIDEO,
            min_detection_confidence=0.5,
        )

        self.face_detector = (
            mp.tasks.vision.FaceDetector.create_from_options(
                options
            )
        )

    def detect(
        self,
        video_path: str | Path,
    ) -> FaceDetectionResult:
        """Detect faces in sampled frames of a video."""

        path = Path(video_path)

        if not path.exists():
            raise FileNotFoundError(
                f"Video file not found: {path}"
            )

        if not path.is_file():
            raise ValueError(
                f"Video path is not a file: {path}"
            )

        capture = cv2.VideoCapture(str(path))

        if not capture.isOpened():
            raise ValueError(
                f"Unable to open video: {path}"
            )

        total_frames = 0
        face_detected_frames = 0
        frame_index = 0

        try:
            fps = capture.get(cv2.CAP_PROP_FPS)

            if fps <= 0:
                raise ValueError(
                    f"Unable to determine video FPS: {path}"
                )

            while True:
                success, frame = capture.read()

                if not success:
                    break

                if (
                    frame_index
                    % self.sample_every_n_frames
                    != 0
                ):
                    frame_index += 1
                    continue

                total_frames += 1

                rgb_frame = cv2.cvtColor(
                    frame,
                    cv2.COLOR_BGR2RGB,
                )

                mp_image = mp.Image(
                    image_format=mp.ImageFormat.SRGB,
                    data=rgb_frame,
                )

                timestamp_ms = int(
                    (frame_index / fps) * 1000
                )

                result = self.face_detector.detect_for_video(
                    mp_image,
                    timestamp_ms,
                )

                if result.detections:
                    face_detected_frames += 1

                frame_index += 1

        finally:
            capture.release()

        face_presence_ratio = (
            face_detected_frames / total_frames
            if total_frames > 0
            else 0.0
        )

        return FaceDetectionResult(
            total_frames=total_frames,
            face_detected_frames=face_detected_frames,
            face_presence_ratio=face_presence_ratio,
        )

    def close(self) -> None:
        """Release the MediaPipe face detector."""

        self.face_detector.close()