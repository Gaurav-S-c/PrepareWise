from app.schemas.learning import (
    TranscriptSegment,
    VideoTranscript,
)
from app.services.learning.transcript.chunker import (
    TranscriptChunker,
)


def main():
    segments = [
        TranscriptSegment(
            text=(
                "Inheritance allows a class to acquire "
                "properties and methods from another class."
            ),
            start=0.0,
            duration=8.0,
        ),
        TranscriptSegment(
            text=(
                "The class that provides the properties "
                "and methods is called the parent class."
            ),
            start=8.0,
            duration=9.0,
        ),
        TranscriptSegment(
            text=(
                "The class that inherits those properties "
                "and methods is called the child class."
            ),
            start=17.0,
            duration=9.0,
        ),
        TranscriptSegment(
            text=(
                "Python supports inheritance by passing "
                "the parent class inside the child class definition."
            ),
            start=26.0,
            duration=10.0,
        ),
        TranscriptSegment(
            text=(
                "Inheritance helps developers reuse existing "
                "code instead of writing the same functionality again."
            ),
            start=36.0,
            duration=10.0,
        ),
    ]

    transcript = VideoTranscript(
        video_id="test_video",
        language="English",
        language_code="en",
        is_generated=False,
        segments=segments,
        full_text=" ".join(segment.text for segment in segments),
    )

    chunker = TranscriptChunker(
        chunk_size=200,
        chunk_overlap=50,
    )

    result = chunker.chunk(transcript)

    print("\n========== CHUNKER TEST ==========")

    print(f"\nVideo ID: {result.video_id}")
    print(f"Chunks created: {len(result.chunks)}")

    for chunk in result.chunks:
        print("\n-----------------------------------")
        print(f"Chunk index: {chunk.chunk_index}")
        print(f"Start: {chunk.start:.2f}s")
        print(f"End: {chunk.end:.2f}s")
        print(f"Text length: {len(chunk.text)}")
        print(f"Text: {chunk.text}")

    print("\n===================================")


if __name__ == "__main__":
    main()