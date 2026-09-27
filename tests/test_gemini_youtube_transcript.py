from google import genai
from google.genai import types
from dotenv import load_dotenv
import os


load_dotenv()


def main():
    print("\n========== GEMINI YOUTUBE TRANSCRIPT TEST ==========\n")

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is not set in the .env file."
        )

    client = genai.Client(
        api_key=api_key
    )

    # YouTube video that we already found through
    # the PrepareWise YouTube search service.
    video_id = "KDcBhTAncU0"

    youtube_url = (
        f"https://www.youtube.com/watch?v={video_id}"
    )

    prompt = """
Analyze this YouTube educational video and generate a
detailed transcript of the spoken content.

Requirements:

1. Transcribe the spoken content as accurately as possible.
2. Divide the transcript into meaningful segments.
3. Include the approximate timestamp for every segment.
4. Keep the transcript in the original spoken language.
5. Do not summarize the video.
6. Do not add information that was not spoken in the video.
7. Return only the transcript with timestamps.

Use this format:

[00:00] First transcript segment.

[00:08] Second transcript segment.

[00:17] Third transcript segment.
"""

    print("YouTube URL:")
    print(youtube_url)

    print("\nSending video to Gemini 3.6 Flash...")
    print("This may take some time.\n")

    response = client.models.generate_content(
        model="gemini-3.6-flash",
        contents=[
            types.Part(
                file_data=types.FileData(
                    file_uri=youtube_url
                )
            ),
            types.Part(
                text=prompt
            ),
        ],
    )

    if not response.text:
        raise RuntimeError(
            "Gemini returned an empty response."
        )

    print("========== GENERATED TRANSCRIPT ==========\n")
    print(response.text)

    print("\n==========================================")
    print("Gemini YouTube transcript test completed.")


if __name__ == "__main__":
    main()