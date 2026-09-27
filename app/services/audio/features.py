from app.services.transcription.whisper import TranscriptSegment


def speech_duration(
    timestamps: list[dict],
    sample_rate: int = 16000,
) -> float:
    """Calculate total detected speech duration."""

    return sum(
        (
            segment["end"] - segment["start"]
        ) / sample_rate
        for segment in timestamps
    )


def pause_durations(
    timestamps: list[dict],
    sample_rate: int = 16000,
) -> list[float]:
    """Calculate pauses between detected speech segments."""

    if not timestamps:
        return []

    pauses = []

    for previous, current in zip(
        timestamps,
        timestamps[1:],
    ):
        pause = (
            current["start"] - previous["end"]
        ) / sample_rate

        if pause > 0:
            pauses.append(pause)

    return pauses


def word_count(transcript: str) -> int:
    """Count whitespace-separated transcript words."""

    return len(transcript.split())


def filler_count(
    transcript: str,
    filler_words: set[str],
) -> int:
    """Count common filler words in the transcript."""

    words = [
        word.strip(".,!?;:").lower()
        for word in transcript.split()
    ]

    return sum(
        word in filler_words
        for word in words
    )


def speaking_rate_wpm(
    word_count_value: int,
    speech_duration_seconds: float,
) -> float:
    """Calculate speaking rate in words per minute."""

    if speech_duration_seconds <= 0:
        return 0.0

    return (
        word_count_value
        / (speech_duration_seconds / 60)
    )


def filler_rate(
    filler_count_value: int,
    word_count_value: int,
) -> float:
    """Calculate filler words as a fraction of total words."""

    if word_count_value <= 0:
        return 0.0

    return filler_count_value / word_count_value