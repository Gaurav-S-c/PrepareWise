
from app.schemas.learning import (
    TranscriptSegment,
    VideoTranscript,
)
from app.services.llm.router import LLMMode, LLMRouter


class EnglishTranscriptTranslator:
    """
    Convert Hindi, Hinglish, or mixed-language transcripts
    into natural English while preserving timestamps.

    Translation is performed in batches using the Learning
    LLM route, allowing fallback from Gemini to Groq.
    """

    def __init__(
        self,
        llm_router: LLMRouter,
        batch_size: int = 30,
    ):
        if batch_size <= 0:
            raise ValueError(
                "Batch size must be greater than 0."
            )

        self.llm_router = llm_router
        self.batch_size = batch_size

    def translate(
        self,
        transcript: VideoTranscript,
    ) -> VideoTranscript:
        """Translate transcript segments into English."""

        if not transcript.segments:
            raise ValueError(
                "Transcript contains no segments."
            )

        if transcript.language_code.lower() == "en":
            return transcript

        translated_segments = []

        for start_index in range(
            0,
            len(transcript.segments),
            self.batch_size,
        ):
            batch = transcript.segments[
                start_index:
                start_index + self.batch_size
            ]

            translated_texts = self._translate_batch(batch)

            if len(translated_texts) != len(batch):
                raise RuntimeError(
                    "The LLM returned a different number "
                    "of translations than input segments."
                )

            for segment, translated_text in zip(
                batch,
                translated_texts,
            ):
                translated_segments.append(
                    TranscriptSegment(
                        text=translated_text,
                        start=segment.start,
                        duration=segment.duration,
                    )
                )

        if not translated_segments:
            raise ValueError(
                "Transcript contains no usable segments."
            )

        full_text = " ".join(
            segment.text
            for segment in translated_segments
        )

        return VideoTranscript(
            video_id=transcript.video_id,
            language="English",
            language_code="en",
            is_generated=transcript.is_generated,
            segments=translated_segments,
            full_text=full_text,
        )

    def _translate_batch(
        self,
        segments: list[TranscriptSegment],
    ) -> list[str]:
        """Translate one batch using the Learning LLM route."""

        transcript_lines = []

        for index, segment in enumerate(segments):
            transcript_lines.append(
                f"SEGMENT {index}:\n{segment.text}"
            )

        transcript_text = "\n\n".join(transcript_lines)

        prompt = f"""
Convert the following video transcript segments
into clear, natural English.

The video may contain Hindi, Hinglish, or mixed
Hindi-English speech.

TRANSCRIPT:

{transcript_text}

INSTRUCTIONS:

1. Translate every segment into English.
2. Return exactly one translation for every input segment.
3. Keep the original segment order.
4. Do not merge segments.
5. Do not split segments.
6. If a segment is already English, keep it in natural English.
7. Convert Hindi and Hinglish into natural, easy-to-read English.
8. Preserve technical terms such as Python, class,
   inheritance, API, machine learning, database, etc.
9. Do not summarize.
10. Do not add information.
11. Do not remove important meaning.
12. Return ONLY the translated segments.
13. Use this exact format:

SEGMENT 0: translated text
SEGMENT 1: translated text
SEGMENT 2: translated text

and so on.
"""

        response = self.llm_router.generate(
            mode=LLMMode.LEARNING,
            prompt=prompt,
        )

        return self._parse_batch_response(
            response,
            expected_count=len(segments),
        )

    @staticmethod
    def _parse_batch_response(
        response: str,
        expected_count: int,
    ) -> list[str]:
        """Parse the LLM's batch translation response."""

        translations = []

        for line in response.splitlines():
            line = line.strip()

            if not line or not line.startswith("SEGMENT "):
                continue

            separator = line.find(":")

            if separator == -1:
                continue

            translated_text = line[separator + 1:].strip()

            if translated_text:
                translations.append(translated_text)

        if len(translations) != expected_count:
            raise RuntimeError(
                "Could not parse the expected number "
                "of translated transcript segments. "
                f"Expected {expected_count}, "
                f"received {len(translations)}."
            )

        return translations
