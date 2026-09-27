from app.schemas.learning import (
    TranscriptSegment,
    VideoTranscript,
)
from app.services.learning.transcript.translator import (
    EnglishTranscriptTranslator,
)
from app.services.llm.client import GeminiClient


def main():
    gemini_client = GeminiClient()

    translator = EnglishTranscriptTranslator(
        gemini_client=gemini_client,
        batch_size=5,
    )

    transcript = VideoTranscript(
        video_id="test-video",
        language="Hindi",
        language_code="hi",
        is_generated=True,
        segments=[
            TranscriptSegment(
                text=(
                    "Agar hum inheritance ki baat karein, "
                    "toh child class parent class se "
                    "properties aur methods inherit karti hai."
                ),
                start=10.0,
                duration=7.0,
            ),
            TranscriptSegment(
                text=(
                    "Inheritance ek important concept hai "
                    "object oriented programming mein."
                ),
                start=17.0,
                duration=8.0,
            ),
            TranscriptSegment(
                text=(
                    "The child class can also have its own methods."
                ),
                start=25.0,
                duration=6.0,
            ),
            TranscriptSegment(
                text=(
                    "Parent class ko hum super class bhi bolte hain."
                ),
                start=31.0,
                duration=6.0,
            ),
            TranscriptSegment(
                text=(
                    "This helps us avoid code duplication."
                ),
                start=37.0,
                duration=5.0,
            ),
            TranscriptSegment(
                text=(
                    "Ab hum Python mein iska implementation dekhenge."
                ),
                start=42.0,
                duration=7.0,
            ),
        ],
        full_text="",
    )

    print("=" * 60)
    print("TESTING BATCH TRANSCRIPT TRANSLATOR")
    print("=" * 60)

    print(
        f"Segments: {len(transcript.segments)}"
    )

    print(
        f"Batch size: {translator.batch_size}"
    )

    expected_requests = (
        len(transcript.segments)
        + translator.batch_size
        - 1
    ) // translator.batch_size

    print(
        f"Expected Gemini requests: "
        f"{expected_requests}"
    )

    print()

    result = translator.translate(
        transcript
    )

    print("=" * 60)
    print("ENGLISH TRANSCRIPT")
    print("=" * 60)

    print(
        f"Language: {result.language}"
    )

    print(
        f"Language Code: {result.language_code}"
    )

    print(
        f"Segments: {len(result.segments)}"
    )

    print()

    for segment in result.segments:
        end_time = (
            segment.start + segment.duration
        )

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