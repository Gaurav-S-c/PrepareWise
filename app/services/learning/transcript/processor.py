from youtube_transcript_api import YouTubeTranscriptApi

from app.schemas.learning import (
    TranscriptSegment,
    VideoTranscript,
)


class YouTubeTranscriptService:
    """
    Fetch the best available transcript from YouTube.

    Priority:
    1. Use an English transcript if available.
    2. Otherwise try YouTube's English translation.
    3. If translation is unavailable, return the original
       transcript so another service can translate it.
    """

    def __init__(self):
        self.api = YouTubeTranscriptApi()

    def fetch(
        self,
        video_id: str,
        languages: list[str] | None = None,
    ) -> VideoTranscript:
        """
        Fetch the best available YouTube transcript.

        This method does not use Gemini.

        If an English transcript is unavailable and YouTube
        cannot translate the available transcript to English,
        the original transcript is returned.
        """

        video_id = video_id.strip()

        if not video_id:
            raise ValueError(
                "Video ID cannot be empty."
            )

        preferred_languages = languages or ["en"]

        transcript_list = self.api.list(video_id)

        # --------------------------------------------------
        # 1. Try to find an English transcript directly.
        # --------------------------------------------------

        try:
            transcript = transcript_list.find_transcript(
                preferred_languages
            )

            fetched_transcript = transcript.fetch()

            return self._convert_to_video_transcript(
                fetched_transcript
            )

        except Exception:
            pass

        # --------------------------------------------------
        # 2. Get available transcripts.
        # --------------------------------------------------

        available_transcripts = list(
            transcript_list
        )

        if not available_transcripts:
            raise ValueError(
                "No YouTube transcripts are available "
                f"for video {video_id}."
            )

        # --------------------------------------------------
        # 3. Try YouTube's translation capability.
        # --------------------------------------------------

        for transcript in available_transcripts:

            if not transcript.is_translatable:
                continue

            try:
                translated_transcript = (
                    transcript.translate("en")
                )

                fetched_transcript = (
                    translated_transcript.fetch()
                )

                return self._convert_to_video_transcript(
                    fetched_transcript
                )

            except Exception:
                continue

        # --------------------------------------------------
        # 4. YouTube translation unavailable.
        #
        # Return the original transcript.
        # Another service can translate it later.
        # --------------------------------------------------

        original_transcript = (
            available_transcripts[0].fetch()
        )

        return self._convert_to_video_transcript(
            original_transcript
        )

    @staticmethod
    def _convert_to_video_transcript(
        transcript,
    ) -> VideoTranscript:
        """
        Convert a FetchedTranscript object into the
        application's VideoTranscript schema.
        """

        segments = [
            TranscriptSegment(
                text=snippet.text.strip(),
                start=snippet.start,
                duration=snippet.duration,
            )
            for snippet in transcript.snippets
            if snippet.text.strip()
        ]

        if not segments:
            raise ValueError(
                "Transcript was found but contains "
                "no usable text."
            )

        full_text = " ".join(
            segment.text
            for segment in segments
        )

        return VideoTranscript(
            video_id=transcript.video_id,
            language=transcript.language,
            language_code=transcript.language_code,
            is_generated=transcript.is_generated,
            segments=segments,
            full_text=full_text,
        )