from pathlib import Path

import pytest

from app.services.audio.analyzer import AudioAnalyzer
from app.services.transcription.whisper import (
    TranscriptSegment,
    TranscriptionResult,
)


class FakeTranscriber:
    """Fake transcriber used for deterministic unit tests."""

    def __init__(self, text: str):
        self.text = text

    def transcribe(
        self,
        audio_path: str | Path,
    ) -> TranscriptionResult:
        return TranscriptionResult(
            text=self.text,
            segments=[
                TranscriptSegment(
                    start=0.0,
                    end=2.0,
                    text=self.text,
                )
            ],
            language="en",
            language_probability=1.0,
        )


def create_analyzer(text: str) -> AudioAnalyzer:
    """Create an analyzer without loading the real Whisper/VAD models."""

    analyzer = AudioAnalyzer.__new__(AudioAnalyzer)
    analyzer.transcriber = FakeTranscriber(text)
    analyzer.vad_model = None

    return analyzer


def test_word_count():
    analyzer = create_analyzer(
        "Hello my name is Rishit"
    )

    assert analyzer._word_count(
        "Hello my name is Rishit"
    ) == 5


def test_filler_count():
    analyzer = create_analyzer(
        "um I basically think uh this is actually good"
    )

    assert analyzer._filler_count(
        "um I basically think uh this is actually good"
    ) == 4


def test_filler_count_is_case_insensitive():
    analyzer = create_analyzer("")

    assert analyzer._filler_count(
        "Um UH Basically"
    ) == 3


def test_speech_duration():
    timestamps = [
        {"start": 0, "end": 16000},
        {"start": 20000, "end": 36000},
    ]

    result = AudioAnalyzer._speech_duration(
        timestamps
    )

    assert result == pytest.approx(2.0)


def test_pause_durations():
    timestamps = [
        {"start": 0, "end": 16000},
        {"start": 24000, "end": 40000},
        {"start": 48000, "end": 64000},
    ]

    pauses = AudioAnalyzer._pause_durations(
        timestamps,
        total_duration=5.0,
    )

    assert pauses == pytest.approx(
        [0.5, 0.5]
    )


def test_pause_durations_ignores_zero_pauses():
    timestamps = [
        {"start": 0, "end": 16000},
        {"start": 16000, "end": 32000},
    ]

    pauses = AudioAnalyzer._pause_durations(
        timestamps,
        total_duration=2.0,
    )

    assert pauses == []


def test_speaking_rate_calculation():
    speech_duration = 30.0
    word_count = 60

    speaking_rate = (
        word_count
        / (speech_duration / 60)
    )

    assert speaking_rate == pytest.approx(120.0)


def test_missing_audio_file():
    analyzer = create_analyzer("")

    with pytest.raises(FileNotFoundError):
        analyzer.analyze(
            "data/audio/file_that_does_not_exist.m4a"
        )