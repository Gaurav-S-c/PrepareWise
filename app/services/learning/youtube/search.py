import html
import os

import httpx
from dotenv import load_dotenv

from app.schemas.learning import (
    YouTubeSearchResult,
    YouTubeVideo,
)


load_dotenv()


class YouTubeSearchService:
    """Search YouTube for embeddable learning videos."""

    BASE_URL = "https://www.googleapis.com/youtube/v3/search"

    def __init__(self):
        self.api_key = os.getenv("YOUTUBE_API_KEY")

        if not self.api_key:
            raise ValueError(
                "YOUTUBE_API_KEY is not set. "
                "Please add it to the .env file."
            )

    def search(
        self,
        query: str,
        max_results: int = 5,
    ) -> YouTubeSearchResult:
        """Search for embeddable YouTube videos."""

        query = query.strip()

        if not query:
            raise ValueError("Search query cannot be empty.")

        if not 1 <= max_results <= 10:
            raise ValueError(
                "max_results must be between 1 and 10."
            )

        params = {
            "part": "snippet",
            "q": query,
            "type": "video",
            "videoEmbeddable": "true",
            "maxResults": max_results,
            "key": self.api_key,
        }

        response = httpx.get(
            self.BASE_URL,
            params=params,
            timeout=10.0,
        )

        response.raise_for_status()

        data = response.json()

        videos = []

        for item in data.get("items", []):
            video_id = item["id"]["videoId"]
            snippet = item["snippet"]

            thumbnails = snippet.get("thumbnails", {})

            thumbnail = (
                thumbnails.get("high")
                or thumbnails.get("medium")
                or thumbnails.get("default")
                or {}
            )

            videos.append(
                YouTubeVideo(
                    video_id=video_id,
                    title=html.unescape(
                        snippet.get("title", "")
                    ),
                    description=html.unescape(
                        snippet.get("description", "")
                    ),
                    channel_title=html.unescape(
                        snippet.get("channelTitle", "")
                    ),
                    thumbnail_url=thumbnail.get("url", ""),
                    embed_url=(
                        "https://www.youtube.com/embed/"
                        f"{video_id}"
                    ),
                )
            )

        return YouTubeSearchResult(
            query=query,
            videos=videos,
        )