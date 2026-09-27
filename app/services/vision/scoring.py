from app.schemas.interview import VisionFeatures, VisionScores


class VisionScorer:
    """Calculate interpretable scores from raw vision features."""

    def score(self, features: VisionFeatures) -> VisionScores:
        """Calculate vision scores from measurable features."""

        face_presence = self._score_face_presence(
            features.face_presence_ratio
        )

        camera_engagement = self._score_camera_engagement(
            features.camera_facing_ratio
        )

        movement_control = self._score_movement_control(
            features.head_movement
        )

        visual_delivery_score = (
            face_presence
            + camera_engagement
            + movement_control
        ) / 3

        return VisionScores(
            face_presence=face_presence,
            camera_engagement=camera_engagement,
            movement_control=movement_control,
            visual_delivery_score=visual_delivery_score,
        )

    @staticmethod
    def _score_face_presence(
        face_presence_ratio: float,
    ) -> float:
        """Score how consistently a face was detected."""

        if face_presence_ratio >= 0.95:
            return 100.0

        if face_presence_ratio >= 0.85:
            return 90.0

        if face_presence_ratio >= 0.70:
            return 75.0

        if face_presence_ratio >= 0.50:
            return 60.0

        return 40.0

    @staticmethod
    def _score_camera_engagement(
        camera_facing_ratio: float,
    ) -> float:
        """Score approximate camera-facing consistency."""

        if camera_facing_ratio >= 0.90:
            return 100.0

        if camera_facing_ratio >= 0.75:
            return 90.0

        if camera_facing_ratio >= 0.60:
            return 75.0

        if camera_facing_ratio >= 0.40:
            return 60.0

        return 40.0

    @staticmethod
    def _score_movement_control(
        head_movement: float,
    ) -> float:
        """
        Score relative head movement.

        The movement value is based on normalized landmark
        displacement between sampled frames. Lower movement
        indicates more stable head position.

        This score does not represent confidence or emotion.
        """

        if head_movement <= 0.01:
            return 100.0

        if head_movement <= 0.02:
            return 90.0

        if head_movement <= 0.04:
            return 75.0

        if head_movement <= 0.06:
            return 60.0

        return 40.0