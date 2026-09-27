import re

from app.schemas.learning import (
    TranscriptSegment,
    VideoTranscript,
)
from app.services.llm.client import GeminiClient


class GeminiTranscriptService:
    """Generate a timestamped transcript from a YouTube video section."""

    def __init__(
        self,
        gemini_client: GeminiClient,
    ):
        self.gemini_client = gemini_client

    def fetch_section(
        self,
        video_id: str,
        start_time: float,
        end_time: float,
        language: str = "English",
        language_code: str = "en",
    ) -> VideoTranscript:
        """Generate a transcript for a bounded section of a YouTube video."""

        video_id = video_id.strip()

        if not video_id:
            raise ValueError(
                "Video ID cannot be empty."
            )

        if start_time < 0:
            raise ValueError(
                "Start time cannot be negative."
            )

        if end_time <= start_time:
            raise ValueError(
                "End time must be greater than start time."
            )

        duration = end_time - start_time

        if duration > 900:
            raise ValueError(
                "Gemini transcript sections cannot exceed 15 minutes."
            )

        youtube_url = (
            f"https://www.youtube.com/watch?v={video_id}"
        )

        prompt = f"""
Analyze the specified section of this YouTube educational video.

VIDEO SECTION:
Start time: {start_time} seconds
End time: {end_time} seconds

TASK:
Generate a transcript of the spoken content from this section.

REQUIREMENTS:

1. Transcribe the spoken content as accurately as possible.
2. Do not summarize the section.
3. Do not add information that was not spoken in the video.
4. Preserve the original spoken language.
5. Divide the transcript into meaningful segments.
6. Provide the approximate start timestamp for every segment.
7. Timestamps must be relative to the original YouTube video.
8. Only include content from the requested section.
9. Do not include explanations or commentary outside the transcript.

Return the transcript using this format:

[MM:SS] Transcript segment.

For example:

[05:10] First transcript segment.

[05:25] Second transcript segment.

[05:42] Third transcript segment.
"""

        transcript_text = self.gemini_client.generate_from_youtube(
            youtube_url=youtube_url,
            prompt=prompt,
        )

        segments = self._parse_transcript(
            transcript_text,
            start_time,
            end_time,
        )

        if not segments:
            raise RuntimeError(
                "Gemini returned transcript text, but no "
                "timestamped segments could be parsed."
            )

        full_text = " ".join(
            segment.text
            for segment in segments
        )

        return VideoTranscript(
            video_id=video_id,
            language=language,
            language_code=language_code,
            is_generated=True,
            segments=segments,
            full_text=full_text,
        )

    @staticmethod
    def _parse_transcript(
        transcript_text: str,
        section_start: float,
        section_end: float,
    ) -> list[TranscriptSegment]:
        """Parse Gemini's timestamped transcript into segments."""

        pattern = re.compile(
            r"\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]\s*(.+)"
        )

        matches = pattern.findall(
            transcript_text
        )

        segments = []

        for index, match in enumerate(matches):
            first = int(match[0])
            second = int(match[1])
            third = match[2]

            if third:
                timestamp = (
                    first * 3600
                    + second * 60
                    + int(third)
                )
            else:
                timestamp = (
                    first * 60
                    + second
                )

            text = match[3].strip()

            if not text:
                continue

            if timestamp < section_start:
                continue

            if timestamp >= section_end:
                continue

            if index + 1 < len(matches):
                next_first = int(matches[index + 1][0])
                next_second = int(matches[index + 1][1])
                next_third = matches[index + 1][2]

                if next_third:
                    next_timestamp = (
                        next_first * 3600
                        + next_second * 60
                        + int(next_third)
                    )
                else:
                    next_timestamp = (
                        next_first * 60
                        + next_second
                    )

                segment_duration = max(
                    0.1,
                    next_timestamp - timestamp,
                )
            else:
                segment_duration = max(
                    0.1,
                    section_end - timestamp,
                )

            segments.append(
                TranscriptSegment(
                    text=text,
                    start=float(timestamp),
                    duration=float(segment_duration),
                )
            )

        return segments