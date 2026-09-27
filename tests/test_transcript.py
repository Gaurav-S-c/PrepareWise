from app.services.learning.transcript.processor import (
    YouTubeTranscriptService,
)


def main():
    service = YouTubeTranscriptService()

    video_id = "KDcBhTAncU0"

    print("=" * 60)
    print("TESTING YOUTUBE TRANSCRIPT SERVICE")
    print("=" * 60)

    print(f"Video ID: {video_id}")
    print()

    result = service.fetch(video_id)

    print("=" * 60)
    print("TRANSCRIPT RESULT")
    print("=" * 60)

    print(f"Video ID: {result.video_id}")
    print(f"Language: {result.language}")
    print(f"Language Code: {result.language_code}")
    print(f"Generated: {result.is_generated}")
    print(f"Segments: {len(result.segments)}")
    print()

    for segment in result.segments[:10]:
        end_time = segment.start + segment.duration

        print(
            f"[{segment.start:.2f}s - "
            f"{end_time:.2f}s]"
        )
        print(segment.text)
        print()

    print("=" * 60)
    print("FULL TEXT PREVIEW")
    print("=" * 60)

    print(result.full_text[:2000])


if __name__ == "__main__":
    main()