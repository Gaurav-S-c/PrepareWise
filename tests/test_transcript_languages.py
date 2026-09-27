from youtube_transcript_api import YouTubeTranscriptApi


def main():
    api = YouTubeTranscriptApi()

    video_id = "KDcBhTAncU0"

    print("=" * 60)
    print("YOUTUBE TRANSCRIPT AVAILABILITY")
    print("=" * 60)

    print(f"Video ID: {video_id}")
    print()

    transcript_list = api.list(video_id)

    for index, transcript in enumerate(transcript_list, start=1):
        print(f"Transcript #{index}")
        print("-" * 60)

        print(f"Language: {transcript.language}")
        print(f"Language code: {transcript.language_code}")
        print(f"Generated: {transcript.is_generated}")
        print(f"Translatable: {transcript.is_translatable}")
        print(
            "Translation languages:"
        )
        print(
            transcript.translation_languages
        )

        print()

    print("=" * 60)


if __name__ == "__main__":
    main()