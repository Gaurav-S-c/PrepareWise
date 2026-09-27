from app.services.learning.youtube.search import (
    YouTubeSearchService,
)


def main():
    youtube = YouTubeSearchService()

    result = youtube.search(
        query="Python OOP inheritance tutorial",
        max_results=5,
    )

    print("\n========== YOUTUBE RESULTS ==========")

    print(f"\nQuery: {result.query}")
    print(f"Videos found: {len(result.videos)}")

    for index, video in enumerate(
        result.videos,
        start=1,
    ):
        print(f"\n{index}. {video.title}")
        print(f"   Channel: {video.channel_title}")
        print(f"   Video ID: {video.video_id}")
        print(f"   Thumbnail: {video.thumbnail_url}")
        print(f"   Embed URL: {video.embed_url}")

    print("\n=====================================")


if __name__ == "__main__":
    main()