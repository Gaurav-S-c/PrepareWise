from dataclasses import dataclass
from pathlib import Path

from faster_whisper import WhisperModel


@dataclass
class TranscriptSegment:
    """A single timestamped transcription segment."""

    start: float
    end: float
    text: str


@dataclass
class TranscriptionResult:
    """Complete transcription result."""

    text: str
    segments: list[TranscriptSegment]
    language: str
    language_probability: float


class WhisperTranscriber:
    """
    CPU-friendly speech transcription service using faster-whisper.

    The model is loaded once when the service is created and reused
    for subsequent transcription requests.
    """

    def __init__(
        self,
        model_size: str = "small",
        device: str = "cpu",
        compute_type: str = "int8",
    ):
        self.model = WhisperModel(
            model_size,
            device=device,
            compute_type=compute_type,
        )

    def transcribe(
        self,
        audio_path: str | Path,
    ) -> TranscriptionResult:
        """
        Transcribe an audio file.

        Returns the complete transcript together with timestamped
        segments and detected language information.
        """

        path = Path(audio_path)

        if not path.exists():
            raise FileNotFoundError(
                f"Audio file not found: {path}"
            )

        if not path.is_file():
            raise ValueError(
                f"Audio path is not a file: {path}"
            )

        segments, info = self.model.transcribe(
            str(path),
            beam_size=5,
            vad_filter=False,
        )

        transcript_segments = []

        for segment in segments:
            text = segment.text.strip()

            if not text:
                continue

            transcript_segments.append(
                TranscriptSegment(
                    start=float(segment.start),
                    end=float(segment.end),
                    text=text,
                )
            )

        full_text = " ".join(
            segment.text
            for segment in transcript_segments
        )

        return TranscriptionResult(
            text=full_text,
            segments=transcript_segments,
            language=info.language,
            language_probability=float(
                info.language_probability
            ),
        )