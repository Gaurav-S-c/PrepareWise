from app.schemas.learning import (
    VideoTranscript,
    TranscriptSegment,
)
from app.services.learning.transcript.processor import (
    YouTubeTranscriptService,
)
from app.services.learning.transcript.gemini_transcript import (
    GeminiTranscriptService,
)
from app.services.learning.transcript.translator import (
    EnglishTranscriptTranslator,
)
from app.services.llm.client import GeminiClient

from app.services.llm.router import LLMRouter


class TranscriptService:
    """
    Unified transcript service for PrepareWise.

    Handles transcript acquisition from YouTube or Gemini
    and converts the resulting transcript into English.

    Priority:

    1. Use YouTube transcript whenever available.
    2. If the YouTube transcript is already English,
       return it without using Gemini.
    3. If the YouTube transcript is non-English,
       translate the transcript text using Gemini.
    4. If YouTube has no usable transcript, use Gemini
       video understanding for bounded sections only.
    """

    def __init__(self,gemini_client: GeminiClient,llm_router: LLMRouter,):
        self.youtube_service = YouTubeTranscriptService()

        self.gemini_service = GeminiTranscriptService(
        gemini_client
        )

        self.translator = EnglishTranscriptTranslator(
        llm_router
        )

    def fetch_full(
        self,
        video_id: str,
        languages: list[str] | None = None,
    ) -> VideoTranscript:
        """
        Fetch the complete transcript from YouTube
        and convert it into English.

        Gemini video understanding is NOT used as a
        fallback for full-video transcripts.

        If YouTube provides:

        - English transcript -> 0 Gemini requests
        - Non-English transcript -> Gemini text translation
        - No transcript -> error
        """

        video_id = video_id.strip()

        if not video_id:
            raise ValueError(
                "Video ID cannot be empty."
            )

        # --------------------------------------------------
        # YouTube is the primary transcript source.
        # --------------------------------------------------

        transcript = self.youtube_service.fetch(
            video_id=video_id,
            languages=languages,
        )

        # --------------------------------------------------
        # Translate only when necessary.
        #
        # English transcripts return immediately and
        # therefore consume zero Gemini requests.
        # --------------------------------------------------

        return self.translator.translate(
            transcript
        )

    def fetch_section(
        self,
        video_id: str,
        start_time: float,
        end_time: float,
        languages: list[str] | None = None,
    ) -> VideoTranscript:
        """
        Fetch a transcript for a specific video section.

        Flow:

        1. Try YouTube transcript.
        2. If available, extract only the requested section.
        3. Convert the section into English if necessary.
        4. If YouTube transcript acquisition fails,
           use Gemini for the requested bounded section.

        Gemini is limited to sections of 15 minutes or less.
        """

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
                "Transcript sections cannot exceed 15 minutes."
            )

        # --------------------------------------------------
        # Try YouTube transcript first.
        #
        # Only transcript acquisition is inside the try
        # block. Other errors must NOT silently trigger
        # Gemini fallback.
        # --------------------------------------------------

        try:
            transcript = self.youtube_service.fetch(
                video_id=video_id,
                languages=languages,
            )

        except Exception as youtube_error:
            # --------------------------------------------------
            # YouTube transcript is unavailable.
            #
            # Gemini can now be used for this bounded section.
            # --------------------------------------------------

            try:
                transcript = self.gemini_service.fetch_section(
                    video_id=video_id,
                    start_time=start_time,
                    end_time=end_time,
                )

            except Exception as gemini_error:
                raise RuntimeError(
                    "Could not obtain a transcript for "
                    "the requested video section."
                ) from gemini_error

            # Gemini already produced an English transcript.
            return self.translator.translate(
                transcript
            )

        # --------------------------------------------------
        # YouTube transcript was successfully obtained.
        # --------------------------------------------------

        section = self._slice_transcript(
            transcript=transcript,
            start_time=start_time,
            end_time=end_time,
        )

        # --------------------------------------------------
        # Translate only the requested section.
        #
        # This prevents us from translating an entire
        # long video when the user only needs a small part.
        # --------------------------------------------------

        return self.translator.translate(
            section
        )

    @staticmethod
    def _slice_transcript(
        transcript: VideoTranscript,
        start_time: float,
        end_time: float,
    ) -> VideoTranscript:
        """
        Extract only transcript segments that overlap
        with the requested time range.

        Segment timestamps are clipped to the requested
        section boundaries.
        """

        selected_segments = []

        for segment in transcript.segments:
            segment_start = segment.start

            segment_end = (
                segment.start + segment.duration
            )

            # --------------------------------------------------
            # Segment ends before requested section.
            # --------------------------------------------------

            if segment_end <= start_time:
                continue

            # --------------------------------------------------
            # Segment starts after requested section.
            # --------------------------------------------------

            if segment_start >= end_time:
                continue

            # --------------------------------------------------
            # Clip segment boundaries to requested section.
            # --------------------------------------------------

            selected_start = max(
                segment_start,
                start_time,
            )

            selected_end = min(
                segment_end,
                end_time,
            )

            selected_segments.append(
                TranscriptSegment(
                    text=segment.text,
                    start=selected_start,
                    duration=(
                        selected_end - selected_start
                    ),
                )
            )

        # --------------------------------------------------
        # No transcript content in requested range.
        # --------------------------------------------------

        if not selected_segments:
            raise ValueError(
                "No transcript content was found "
                "in the requested time range."
            )

        full_text = " ".join(
            segment.text
            for segment in selected_segments
        )

        return VideoTranscript(
            video_id=transcript.video_id,
            language=transcript.language,
            language_code=transcript.language_code,
            is_generated=transcript.is_generated,
            segments=selected_segments,
            full_text=full_text,
        )