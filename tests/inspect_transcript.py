from youtube_transcript_api import YouTubeTranscriptApi


def main():
    api = YouTubeTranscriptApi()

    video_id = "KDcBhTAncU0"

    print("=" * 60)
    print("INSPECTING YOUTUBE TRANSCRIPT OBJECT")
    print("=" * 60)

    transcript_list = api.list(video_id)

    for transcript in transcript_list:
        print()
        print("Transcript object:")
        print(type(transcript))

        print()
        print("Available attributes:")
        print(dir(transcript))

        print()
        print("Language:")
        print(transcript.language)

        print()
        print("Language code:")
        print(transcript.language_code)

        print()
        print("Generated:")
        print(transcript.is_generated)

        print()
        print("Translatable:")
        print(transcript.is_translatable)

        print()
        print("Fetching transcript...")

        fetched = transcript.fetch()

        print()
        print("Fetched object:")
        print(type(fetched))

        print()
        print("Fetched object attributes:")
        print(dir(fetched))

        print()
        print("Fetched object representation:")
        print(fetched)

        break


if __name__ == "__main__":
    main()