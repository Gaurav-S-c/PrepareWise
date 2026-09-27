from app.services.learning.transcript.service import TranscriptService
from app.services.llm.client import GeminiClient


VIDEO_ID = "KDcBhTAncU0"


def main():
    print("\n========================================")
    print("REAL TRANSCRIPT SERVICE TEST")
    print("========================================")

    # --------------------------------------------------
    # Create the real Gemini client.
    # --------------------------------------------------

    gemini_client = GeminiClient()

    # --------------------------------------------------
    # Create the real TranscriptService.
    # --------------------------------------------------

    transcript_service = TranscriptService(
        gemini_client=gemini_client
    )

    # --------------------------------------------------
    # Fetch only the first 2 minutes.
    #
    # YouTube transcript should be used first.
    # Gemini should only translate the selected
    # transcript section because the source is Hindi.
    # --------------------------------------------------

    print("\nFetching transcript section...")
    print("Video ID:", VIDEO_ID)
    print("Section: 0 - 120 seconds")

    transcript = transcript_service.fetch_section(
        video_id=VIDEO_ID,
        start_time=0,
        end_time=120,
    )

    # --------------------------------------------------
    # Display basic information.
    # --------------------------------------------------

    print("\n========================================")
    print("RESULT")
    print("========================================")

    print("Video ID:", transcript.video_id)
    print("Language:", transcript.language)
    print("Language Code:", transcript.language_code)
    print("Generated:", transcript.is_generated)
    print("Segments:", len(transcript.segments))

    # --------------------------------------------------
    # Display first 10 translated segments.
    # --------------------------------------------------

    print("\nFirst translated segments:\n")

    for segment in transcript.segments[:10]:
        end_time = (
            segment.start +
            segment.duration
        )

        print(
            f"[{segment.start:.2f}s - "
            f"{end_time:.2f}s] "
            f"{segment.text}"
        )

    # --------------------------------------------------
    # Basic validation.
    # --------------------------------------------------

    assert transcript.video_id == VIDEO_ID

    assert transcript.language_code == "en"

    assert transcript.language == "English"

    assert len(transcript.segments) > 0

    assert transcript.full_text.strip()

    # --------------------------------------------------
    # Verify timestamps are inside requested section.
    # --------------------------------------------------

    for segment in transcript.segments:
        assert segment.start >= 0
        assert segment.start < 120

        end_time = (
            segment.start +
            segment.duration
        )

        assert end_time <= 120

    # --------------------------------------------------
    # Final result.
    # --------------------------------------------------

    print("\n========================================")
    print("REAL TRANSCRIPT SERVICE TEST PASSED")
    print("========================================")

    print(
        "\nYouTube transcript acquisition, "
        "section extraction, and Gemini translation "
        "worked together successfully."
    )


if __name__ == "__main__":
    main()