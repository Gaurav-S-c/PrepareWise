from app.schemas.learning import (
    TranscriptSegment,
    VideoTranscript,
)
from app.services.learning.transcript.service import (
    TranscriptService,
)


# ==========================================================
# Fake YouTube Service
# ==========================================================

class FakeYouTubeTranscriptService:
    """Fake YouTube transcript service for testing."""

    def __init__(
        self,
        transcript=None,
        should_fail=False,
    ):
        self.transcript = transcript
        self.should_fail = should_fail
        self.calls = []

    def fetch(
        self,
        video_id,
        languages=None,
    ):
        self.calls.append(
            {
                "video_id": video_id,
                "languages": languages,
            }
        )

        if self.should_fail:
            raise RuntimeError(
                "Simulated YouTube transcript failure."
            )

        return self.transcript


# ==========================================================
# Fake Gemini Video Transcript Service
# ==========================================================

class FakeGeminiTranscriptService:
    """Fake Gemini video transcript service."""

    def __init__(self, transcript=None):
        self.transcript = transcript
        self.calls = []

    def fetch_section(
        self,
        video_id,
        start_time,
        end_time,
    ):
        self.calls.append(
            {
                "video_id": video_id,
                "start_time": start_time,
                "end_time": end_time,
            }
        )

        return self.transcript


# ==========================================================
# Fake English Translator
# ==========================================================

class FakeEnglishTranscriptTranslator:
    """
    Fake translator.

    This lets us verify whether the translator is called
    without making any Gemini API request.
    """

    def __init__(self):
        self.calls = []

    def translate(self, transcript):
        self.calls.append(transcript)

        # Simulate translation into English.
        translated_segments = []

        for segment in transcript.segments:
            translated_segments.append(
                TranscriptSegment(
                    text=f"Translated: {segment.text}",
                    start=segment.start,
                    duration=segment.duration,
                )
            )

        return VideoTranscript(
            video_id=transcript.video_id,
            language="English",
            language_code="en",
            is_generated=transcript.is_generated,
            segments=translated_segments,
            full_text=" ".join(
                segment.text
                for segment in translated_segments
            ),
        )


# ==========================================================
# Helper: Create Test Transcript
# ==========================================================

def create_transcript(
    language="English",
    language_code="en",
):
    segments = [
        TranscriptSegment(
            text="Python classes are used to create objects.",
            start=0.0,
            duration=5.0,
        ),
        TranscriptSegment(
            text="Inheritance allows classes to reuse behavior.",
            start=5.0,
            duration=5.0,
        ),
        TranscriptSegment(
            text="Polymorphism allows different implementations.",
            start=10.0,
            duration=5.0,
        ),
    ]

    return VideoTranscript(
        video_id="test_video",
        language=language,
        language_code=language_code,
        is_generated=True,
        segments=segments,
        full_text=" ".join(
            segment.text
            for segment in segments
        ),
    )


# ==========================================================
# Build Service With Fakes
# ==========================================================

def build_service(
    youtube_transcript=None,
    youtube_should_fail=False,
    gemini_transcript=None,
):
    """
    Create TranscriptService and replace its dependencies
    with fake services.
    """

    service = TranscriptService(
        gemini_client=None,
        llm_router=None,
    )

    service.youtube_service = (
        FakeYouTubeTranscriptService(
            transcript=youtube_transcript,
            should_fail=youtube_should_fail,
        )
    )

    service.gemini_service = (
        FakeGeminiTranscriptService(
            transcript=gemini_transcript,
        )
    )

    service.translator = (
        FakeEnglishTranscriptTranslator()
    )

    return service


# ==========================================================
# Test 1: English Full Transcript
# ==========================================================

def test_english_full_transcript():
    transcript = create_transcript(
        language="English",
        language_code="en",
    )

    service = build_service(
        youtube_transcript=transcript,
    )

    result = service.fetch_full(
        video_id="test_video",
    )

    assert result.video_id == "test_video"
    assert result.language_code == "en"
    assert len(result.segments) == 3

    # English transcript should still pass through
    # the translator interface, but the real translator
    # would return immediately without Gemini.
    assert len(service.translator.calls) == 1

    # Gemini video fallback must NOT be used.
    assert len(service.gemini_service.calls) == 0

    print(
        "\nTest 1 passed: "
        "English full transcript."
    )


# ==========================================================
# Test 2: Non-English Full Transcript
# ==========================================================

def test_non_english_full_transcript():
    transcript = create_transcript(
        language="Hindi",
        language_code="hi",
    )

    service = build_service(
        youtube_transcript=transcript,
    )

    result = service.fetch_full(
        video_id="test_video",
    )

    assert result.video_id == "test_video"
    assert result.language_code == "en"
    assert result.language == "English"

    assert len(result.segments) == 3

    # Translator should have received the YouTube transcript.
    assert len(service.translator.calls) == 1

    translated_input = service.translator.calls[0]

    assert translated_input.language_code == "hi"

    # Gemini video fallback must NOT be used.
    assert len(service.gemini_service.calls) == 0

    print(
        "\nTest 2 passed: "
        "Non-English full transcript."
    )


# ==========================================================
# Test 3: Section Extraction
# ==========================================================

def test_section_extraction():
    transcript = VideoTranscript(
        video_id="test_video",
        language="English",
        language_code="en",
        is_generated=True,
        segments=[
            TranscriptSegment(
                text="First section.",
                start=0.0,
                duration=5.0,
            ),
            TranscriptSegment(
                text="Second section.",
                start=5.0,
                duration=5.0,
            ),
            TranscriptSegment(
                text="Third section.",
                start=10.0,
                duration=5.0,
            ),
        ],
        full_text=(
            "First section. "
            "Second section. "
            "Third section."
        ),
    )

    service = build_service(
        youtube_transcript=transcript,
    )

    result = service.fetch_section(
        video_id="test_video",
        start_time=4.0,
        end_time=11.0,
    )

    assert len(result.segments) == 3

    # First segment should be clipped.
    assert result.segments[0].start == 4.0
    assert result.segments[0].duration == 1.0

    # Second segment should remain intact.
    assert result.segments[1].start == 5.0
    assert result.segments[1].duration == 5.0

    # Third segment should be clipped.
    assert result.segments[2].start == 10.0
    assert result.segments[2].duration == 1.0

    # Gemini video fallback must NOT be used.
    assert len(service.gemini_service.calls) == 0

    print(
        "\nTest 3 passed: "
        "Section extraction."
    )


# ==========================================================
# Test 4: YouTube Failure → Gemini Section Fallback
# ==========================================================

def test_gemini_section_fallback():
    gemini_transcript = VideoTranscript(
        video_id="test_video",
        language="English",
        language_code="en",
        is_generated=True,
        segments=[
            TranscriptSegment(
                text="Gemini generated transcript.",
                start=0.0,
                duration=5.0,
            ),
        ],
        full_text="Gemini generated transcript.",
    )

    service = build_service(
        youtube_should_fail=True,
        gemini_transcript=gemini_transcript,
    )

    result = service.fetch_section(
        video_id="test_video",
        start_time=0.0,
        end_time=5.0,
    )

    assert result.video_id == "test_video"
    assert len(result.segments) == 1

    # YouTube should have been attempted.
    assert len(service.youtube_service.calls) == 1

    # Gemini should now have been used.
    assert len(service.gemini_service.calls) == 1

    gemini_call = service.gemini_service.calls[0]

    assert gemini_call["video_id"] == "test_video"
    assert gemini_call["start_time"] == 0.0
    assert gemini_call["end_time"] == 5.0

    print(
        "\nTest 4 passed: "
        "Gemini section fallback."
    )


# ==========================================================
# Test 5: Invalid Section
# ==========================================================

def test_invalid_section():
    transcript = create_transcript()

    service = build_service(
        youtube_transcript=transcript,
    )

    try:
        service.fetch_section(
            video_id="test_video",
            start_time=10.0,
            end_time=5.0,
        )

        assert False, (
            "Expected ValueError for invalid section."
        )

    except ValueError as error:
        assert (
            "End time must be greater than start time"
            in str(error)
        )

    print(
        "\nTest 5 passed: "
        "Invalid section validation."
    )


# ==========================================================
# Main
# ==========================================================

def main():
    print("\n========================================")
    print("TRANSCRIPT SERVICE MOCK TEST")
    print("========================================")

    test_english_full_transcript()
    test_non_english_full_transcript()
    test_section_extraction()
    test_gemini_section_fallback()
    test_invalid_section()

    print("\n========================================")
    print("ALL TRANSCRIPT SERVICE TESTS PASSED")
    print("NO REAL GEMINI REQUESTS WERE MADE")
    print("========================================")


if __name__ == "__main__":
    main()