from app.services.learning.transcript.gemini_transcript import (
    GeminiTranscriptService,
)
from app.services.llm.client import GeminiClient


def main():
    print("\n========== GEMINI TRANSCRIPT SERVICE TEST ==========\n")

    gemini_client = GeminiClient()

    transcript_service = GeminiTranscriptService(
        gemini_client=gemini_client
    )

    video_id = "KDcBhTAncU0"

    print(f"Video ID: {video_id}")
    print("Requested section: 0s - 300s")
    print("\nSending section to Gemini...\n")

    result = transcript_service.fetch_section(
        video_id=video_id,
        start_time=0,
        end_time=300,
    )

    print("========== TRANSCRIPT RESULT ==========\n")

    print(f"Video ID: {result.video_id}")
    print(f"Language: {result.language}")
    print(f"Language code: {result.language_code}")
    print(f"Generated: {result.is_generated}")
    print(f"Segments: {len(result.segments)}")

    print("\n----------------------------------------")

    for index, segment in enumerate(
        result.segments,
        start=1,
    ):
        print(f"\nSegment {index}")
        print(f"Start: {segment.start:.2f}s")
        print(f"Duration: {segment.duration:.2f}s")
        print(f"Text: {segment.text}")

    print("\n----------------------------------------")
    print("\nFull transcript:\n")
    print(result.full_text)

    print("\n========================================")
    print("Gemini transcript service test completed.")


if __name__ == "__main__":
    main()