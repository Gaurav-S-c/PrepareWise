from app.schemas.learning import TranscriptRetrievalRequest

from app.services.learning.transcript.processor import (
    YouTubeTranscriptService,
)

from app.services.learning.transcript.retriever import (
    TranscriptRetriever,
)


VIDEO_ID = "KDcBhTAncU0"


def main():
    print("\n========================================")
    print("REAL TRANSCRIPT + FAISS RETRIEVAL TEST")
    print("========================================")

    # --------------------------------------------------
    # 1. Fetch the real YouTube transcript.
    #
    # IMPORTANT:
    # We use YouTubeTranscriptService directly here.
    # Therefore Gemini is NOT used.
    # --------------------------------------------------

    print("\n[1] Fetching YouTube transcript...")

    youtube_service = YouTubeTranscriptService()

    transcript = youtube_service.fetch(
        video_id=VIDEO_ID,
    )

    print(
        f"Video ID: {transcript.video_id}"
    )

    print(
        f"Language: {transcript.language}"
    )

    print(
        f"Language code: {transcript.language_code}"
    )

    print(
        f"Segments: {len(transcript.segments)}"
    )

    assert transcript.video_id == VIDEO_ID
    assert len(transcript.segments) > 0

    # --------------------------------------------------
    # 2. Create the real FAISS retriever.
    # --------------------------------------------------

    print("\n[2] Loading embedding model...")

    retriever = TranscriptRetriever()

    print("Embedding model loaded.")

    # --------------------------------------------------
    # 3. Define a question related to the video.
    # --------------------------------------------------

    question = (
        "What is inheritance and why is it used "
        "in object oriented programming?"
    )

    print("\n[3] Question:")
    print(question)

    # --------------------------------------------------
    # 4. Create retrieval request.
    # --------------------------------------------------

    request = TranscriptRetrievalRequest(
        transcript=transcript,
        question=question,
        top_k=4,
    )

    # --------------------------------------------------
    # 5. Retrieve relevant chunks.
    # --------------------------------------------------

    print("\n[4] Running FAISS retrieval...")

    result = retriever.retrieve(
        request
    )

    print(
        f"\nRetrieved chunks: "
        f"{len(result.chunks)}"
    )

    assert len(result.chunks) > 0

    # --------------------------------------------------
    # 6. Display retrieved chunks.
    # --------------------------------------------------

    print("\n========================================")
    print("RETRIEVED CHUNKS")
    print("========================================")

    for index, chunk in enumerate(
        result.chunks,
        start=1,
    ):
        print(
            f"\n--- Chunk {index} ---"
        )

        print(
            f"Chunk index: "
            f"{chunk.chunk_index}"
        )

        print(
            f"Timestamp: "
            f"[{chunk.start:.2f}s - "
            f"{chunk.end:.2f}s]"
        )

        print(
            f"Distance score: "
            f"{chunk.relevance_score:.4f}"
        )

        print("Text:")

        print(chunk.text)

    # --------------------------------------------------
    # 7. Validate returned data.
    # --------------------------------------------------

    for chunk in result.chunks:
        assert chunk.text.strip()

        assert chunk.start >= 0

        assert chunk.end > chunk.start

    # --------------------------------------------------
    # 8. Final result.
    # --------------------------------------------------

    print("\n========================================")
    print("REAL RETRIEVAL TEST PASSED")
    print("========================================")

    print(
        "\nNo Gemini API request was required."
    )

    print(
        "YouTube transcript → "
        "chunking → embeddings → FAISS → "
        "relevant transcript chunks"
    )


if __name__ == "__main__":
    main()