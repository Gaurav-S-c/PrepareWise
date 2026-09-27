from app.schemas.learning import (
    TranscriptSegment,
    VideoTranscript,
    TranscriptRetrievalRequest,
)
from app.services.learning.transcript.retriever import (
    TranscriptRetriever,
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
        full_text=" ".join(
            segment.text for segment in segments
        ),
    )

    request = TranscriptRetrievalRequest(
        transcript=transcript,
        question="What is a child class?",
        top_k=2,
    )

    retriever = TranscriptRetriever(
        chunk_size=100,
        chunk_overlap=20,
    )
    result = retriever.retrieve(request)

    print("\n========== RETRIEVER TEST ==========")

    print(f"\nVideo ID: {result.video_id}")
    print(f"Question: {result.question}")
    print(f"Chunks retrieved: {len(result.chunks)}")

    for index, chunk in enumerate(
        result.chunks,
        start=1,
    ):
        print("\n-----------------------------------")
        print(f"Result {index}")
        print(f"Chunk index: {chunk.chunk_index}")
        print(f"Start: {chunk.start:.2f}s")
        print(f"End: {chunk.end:.2f}s")
        print(f"Score: {chunk.relevance_score:.4f}")
        print(f"Text: {chunk.text}")

    print("\n====================================")


if __name__ == "__main__":
    main()