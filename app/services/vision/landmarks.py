from dataclasses import dataclass
from pathlib import Path

import cv2
import mediapipe as mp


MODEL_PATH = Path("data/models/face_landmarker.task")


@dataclass
class FaceLandmarkResult:
    """Frame-level facial landmark measurements."""

    total_frames: int
    face_detected_frames: int
    face_presence_ratio: float

    looking_toward_camera_frames: int
    looking_away_frames: int
    looking_toward_camera_ratio: float
    looking_away_ratio: float

    head_movement: float


class FaceLandmarker:
    """
    Extract facial landmarks and estimate head orientation.

    The component measures:
        - face presence
        - approximate camera-facing orientation
        - relative head movement

    It does not infer emotion, identity, confidence,
    nervousness, or other subjective states.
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
                f"Face landmarker model not found: {model_path}"
            )

        self.sample_every_n_frames = sample_every_n_frames

        base_options = mp.tasks.BaseOptions(
            model_asset_path=str(model_path)
        )

        options = mp.tasks.vision.FaceLandmarkerOptions(
            base_options=base_options,
            running_mode=mp.tasks.vision.RunningMode.VIDEO,
            num_faces=1,
            min_face_detection_confidence=0.5,
            min_face_presence_confidence=0.5,
            min_tracking_confidence=0.5,
        )

        self.landmarker = (
            mp.tasks.vision.FaceLandmarker.create_from_options(
                options
            )
        )

    def detect(
        self,
        video_path: str | Path,
    ) -> FaceLandmarkResult:
        """Analyze facial landmarks and camera-facing orientation."""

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
        looking_toward_camera_frames = 0
        looking_away_frames = 0

        movement_values = []
        previous_nose = None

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

                result = self.landmarker.detect_for_video(
                    mp_image,
                    timestamp_ms,
                )

                if not result.face_landmarks:
                    frame_index += 1
                    continue

                face_detected_frames += 1

                landmarks = result.face_landmarks[0]

                if self._is_looking_toward_camera(
                    landmarks
                ):
                    looking_toward_camera_frames += 1
                else:
                    looking_away_frames += 1

                nose = landmarks[1]

                if previous_nose is not None:
                    movement = (
                        (nose.x - previous_nose[0]) ** 2
                        + (nose.y - previous_nose[1]) ** 2
                    ) ** 0.5

                    movement_values.append(movement)

                previous_nose = (
                    nose.x,
                    nose.y,
                )

                frame_index += 1

        finally:
            capture.release()

        face_presence_ratio = (
            face_detected_frames / total_frames
            if total_frames > 0
            else 0.0
        )

        looking_toward_camera_ratio = (
            looking_toward_camera_frames
            / face_detected_frames
            if face_detected_frames > 0
            else 0.0
        )

        looking_away_ratio = (
            looking_away_frames / face_detected_frames
            if face_detected_frames > 0
            else 0.0
        )

        average_head_movement = (
            sum(movement_values) / len(movement_values)
            if movement_values
            else 0.0
        )

        return FaceLandmarkResult(
            total_frames=total_frames,
            face_detected_frames=face_detected_frames,
            face_presence_ratio=face_presence_ratio,
            looking_toward_camera_frames=(
                looking_toward_camera_frames
            ),
            looking_away_frames=looking_away_frames,
            looking_toward_camera_ratio=(
                looking_toward_camera_ratio
            ),
            looking_away_ratio=looking_away_ratio,
            head_movement=average_head_movement,
        )

    @staticmethod
    def _is_looking_toward_camera(
        landmarks,
    ) -> bool:
        """
        Estimate whether the face is oriented toward the camera.

        This is a coarse head-orientation measurement,
        not an eye-tracking system.
        """

        nose = landmarks[1]
        left_eye = landmarks[33]
        right_eye = landmarks[263]
        forehead = landmarks[10]
        chin = landmarks[152]

        eye_center_x = (
            left_eye.x + right_eye.x
        ) / 2.0

        eye_center_y = (
            left_eye.y + right_eye.y
        ) / 2.0

        eye_distance = abs(
            right_eye.x - left_eye.x
        )

        if eye_distance < 1e-6:
            return False

        horizontal_offset = (
            abs(nose.x - eye_center_x)
            / eye_distance
        )

        face_height = abs(
            chin.y - forehead.y
        )

        if face_height < 1e-6:
            return False

        vertical_offset = (
            abs(nose.y - eye_center_y)
            / face_height
        )

        return (
            horizontal_offset <= 0.30
            and vertical_offset <= 0.35
        )

    def close(self) -> None:
        """Release the MediaPipe face landmarker."""

        self.landmarker.close()