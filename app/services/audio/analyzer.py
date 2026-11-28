from pathlib import Path

import av
import numpy as np
import torch

from app.schemas.interview import AudioFeatures
from app.services.audio.features import (
    filler_count,
    filler_rate,
    pause_durations,
    speaking_rate_wpm,
    speech_duration,
    word_count,
)
from app.services.transcription.whisper import (
    TranscriptionResult,
    WhisperTranscriber,
    )
from silero_vad import get_speech_timestamps, load_silero_vad


SAMPLE_RATE = 16000
LONG_PAUSE_THRESHOLD = 1.0

FILLER_WORDS = {
    "um",
    "uh",
    "erm",
    "hmm",
    "like",
    "basically",
    "actually",
}


class AudioAnalyzer:
    """
    Extract measurable delivery features from interview audio.

    Whisper provides:
        - transcript
        - word count
        - timestamps

    Silero VAD provides:
        - speech segments
        - speech/silence timing

    Feature calculations are delegated to audio/features.py.

    No subjective confidence or emotion inference is performed.
    """

    def __init__(
        self,
        transcriber: WhisperTranscriber | None = None,
    ):
        self.transcriber = transcriber or WhisperTranscriber()
        self.vad_model = load_silero_vad()

    def analyze(
        self,
        audio_path: str | Path,
        transcription: TranscriptionResult | None = None,
    ) -> AudioFeatures:
        """Analyze one interview audio recording."""

        path = Path(audio_path)

        if not path.exists():
            raise FileNotFoundError(
                f"Audio file not found: {path}"
            )

        if not path.is_file():
            raise ValueError(
                f"Audio path is not a file: {path}"
            )

        audio = self._load_audio(path)

        duration_seconds = (
            len(audio) / SAMPLE_RATE
        )

        speech_timestamps = get_speech_timestamps(
            audio,
            self.vad_model,
            sampling_rate=SAMPLE_RATE,
        )

        speech_duration_seconds = speech_duration(
            speech_timestamps,
            sample_rate=SAMPLE_RATE,
        )

        silence_duration_seconds = max(
            0.0,
            duration_seconds - speech_duration_seconds,
        )

        speech_ratio = (
            speech_duration_seconds / duration_seconds
            if duration_seconds > 0
            else 0.0
        )

        pause_values = pause_durations(
            speech_timestamps,
            sample_rate=SAMPLE_RATE,
        )

        pause_count = len(pause_values)

        average_pause_duration = (
            sum(pause_values) / pause_count
            if pause_count > 0
            else 0.0
        )

        long_pause_count = sum(
            pause >= LONG_PAUSE_THRESHOLD
            for pause in pause_values
        )

        if transcription is None:
            transcription = self.transcriber.transcribe(path)

        word_count_value = word_count(
            transcription.text
        )

        speaking_rate = speaking_rate_wpm(
            word_count_value,
            speech_duration_seconds,
        )

        filler_count_value = filler_count(
            transcription.text,
            FILLER_WORDS,
        )

        filler_rate_value = filler_rate(
            filler_count_value,
            word_count_value,
        )

        return AudioFeatures(
            duration_seconds=duration_seconds,
            speech_duration_seconds=speech_duration_seconds,
            silence_duration_seconds=silence_duration_seconds,
            speech_ratio=speech_ratio,
            word_count=word_count_value,
            speaking_rate_wpm=speaking_rate,
            pause_count=pause_count,
            average_pause_duration=average_pause_duration,
            long_pause_count=long_pause_count,
            filler_count=filler_count_value,
            filler_rate=filler_rate_value,
        )

    @staticmethod
    def _load_audio(
        path: Path,
    ) -> torch.Tensor:
        """Decode audio with PyAV and convert it to mono 16 kHz."""

        container = av.open(str(path))

        try:
            audio_stream = next(
                (
                    stream
                    for stream in container.streams
                    if stream.type == "audio"
                ),
                None,
            )

            if audio_stream is None:
                raise ValueError(
                    f"No audio stream found in: {path}"
                )

            resampler = av.AudioResampler(
                format="fltp",
                layout="mono",
                rate=SAMPLE_RATE,
            )

            samples = []

            for frame in container.decode(
                audio_stream
            ):
                output_frames = resampler.resample(
                    frame
                )

                if not isinstance(
                    output_frames,
                    list,
                ):
                    output_frames = [output_frames]

                for output_frame in output_frames:
                    data = output_frame.to_ndarray()

                    samples.append(
                        data.reshape(-1)
                    )

            if not samples:
                raise ValueError(
                    f"No audio samples decoded from: {path}"
                )

            audio = np.concatenate(
                samples
            ).astype(np.float32)

            audio = np.nan_to_num(audio)

            max_amplitude = np.max(
                np.abs(audio)
            )

            if max_amplitude > 1.0:
                audio /= max_amplitude

            return torch.from_numpy(audio)

        finally:
            container.close()

    @staticmethod
    def _speech_duration(
        timestamps: list[dict],
    ) -> float:
        """Backward-compatible wrapper for speech duration."""

        return speech_duration(
            timestamps,
            sample_rate=SAMPLE_RATE,
        )

    @staticmethod
    def _pause_durations(
        timestamps: list[dict],
        total_duration: float,
    ) -> list[float]:
        """Backward-compatible wrapper for pause durations."""

        return pause_durations(
            timestamps,
            sample_rate=SAMPLE_RATE,
        )

    @staticmethod
    def _word_count(
        transcript: str,
    ) -> int:
        """Backward-compatible wrapper for word count."""

        return word_count(transcript)

    @staticmethod
    def _filler_count(
        transcript: str,
    ) -> int:
        """Backward-compatible wrapper for filler counting."""

        return filler_count(
            transcript,
            FILLER_WORDS,
        )