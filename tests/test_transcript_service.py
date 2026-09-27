from app.services.learning.transcript.service import TranscriptService
from app.services.llm.client import GeminiClient


def main():
    gemini_client = GeminiClient()

    transcript_service = TranscriptService(
        gemini_client
    )

    # Use the same video that we already tested with Gemini.
    video_id = "KDcBhTAncU0"

    print("=" * 60)
    print("TESTING TRANSCRIPT SERVICE")
    print("=" * 60)

    print(f"Video ID: {video_id}")
    print("Requested section: 0s - 300s")
    print()

    result = transcript_service.fetch_section(
        video_id=video_id,
        start_time=0,
        end_time=300,
    )

    print("=" * 60)
    print("FINAL ENGLISH TRANSCRIPT")
    print("=" * 60)

    print(f"Video ID: {result.video_id}")
    print(f"Language: {result.language}")
    print(f"Language Code: {result.language_code}")
    print(f"Segments: {len(result.segments)}")
    print()

    for segment in result.segments:
        end_time = segment.start + segment.duration

        print(
            f"[{segment.start:.2f}s - "
            f"{end_time:.2f}s]"
        )
        print(segment.text)
        print()

    print("=" * 60)
    print("FULL TEXT")
    print("=" * 60)
    print(result.full_text)


if __name__ == "__main__":
    main()