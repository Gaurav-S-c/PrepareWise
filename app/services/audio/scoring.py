from app.schemas.interview import AudioFeatures, AudioScores


class AudioScorer:
    """Calculate interpretable delivery scores from audio features."""

    def score(
        self,
        features: AudioFeatures,
    ) -> AudioScores:
        """Calculate delivery scores from raw audio features."""

        fluency = self._score_fluency(
            features.speech_ratio
        )

        pacing = self._score_pacing(
            features.speaking_rate_wpm
        )

        pause_control = self._score_pause_control(
            features.average_pause_duration,
            features.long_pause_count,
        )

        filler_control = self._score_filler_control(
            features.filler_rate
        )

        delivery_score = (
            fluency
            + pacing
            + pause_control
            + filler_control
        ) / 4

        return AudioScores(
            fluency=fluency,
            pacing=pacing,
            pause_control=pause_control,
            filler_control=filler_control,
            delivery_score=delivery_score,
        )

    @staticmethod
    def _score_fluency(
        speech_ratio: float,
    ) -> float:
        """Score how continuously the candidate speaks."""

        if speech_ratio >= 0.70:
            return 100.0

        if speech_ratio >= 0.55:
            return 85.0

        if speech_ratio >= 0.40:
            return 70.0

        if speech_ratio >= 0.25:
            return 50.0

        return 30.0

    @staticmethod
    def _score_pacing(
        speaking_rate_wpm: float,
    ) -> float:
        """Score speaking rate using an interview-oriented range."""

        if 120 <= speaking_rate_wpm <= 160:
            return 100.0

        if 110 <= speaking_rate_wpm < 120:
            return 90.0

        if 160 < speaking_rate_wpm <= 175:
            return 90.0

        if 100 <= speaking_rate_wpm < 110:
            return 75.0

        if 175 < speaking_rate_wpm <= 190:
            return 75.0

        if 85 <= speaking_rate_wpm < 100:
            return 60.0

        if 190 < speaking_rate_wpm <= 210:
            return 60.0

        return 40.0

    @staticmethod
    def _score_pause_control(
        average_pause_duration: float,
        long_pause_count: int,
    ) -> float:
        """Score control of pauses during speech."""

        score = 100.0

        if average_pause_duration > 0.75:
            score -= 20.0
        elif average_pause_duration > 0.50:
            score -= 10.0

        score -= min(
            long_pause_count * 10.0,
            40.0,
        )

        return max(score, 0.0)

    @staticmethod
    def _score_filler_control(
        filler_rate: float,
    ) -> float:
        """Score frequency of detected filler words."""

        if filler_rate <= 0.01:
            return 100.0

        if filler_rate <= 0.03:
            return 90.0

        if filler_rate <= 0.05:
            return 80.0

        if filler_rate <= 0.08:
            return 65.0

        if filler_rate <= 0.12:
            return 50.0

        return 30.0