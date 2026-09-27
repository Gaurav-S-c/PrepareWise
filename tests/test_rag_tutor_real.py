from app.schemas.learning import (
    TranscriptRetrievalRequest,
    TutorRequest,
)

from app.services.llm.client import GeminiClient

from app.services.learning.transcript.processor import (
    YouTubeTranscriptService,
)

from app.services.learning.transcript.retriever import (
    TranscriptRetriever,
)

from app.services.learning.tutor.chatbot import (
    AITutor,
)


VIDEO_ID = "KDcBhTAncU0"


def main():
    print("\n========================================")
    print("REAL RAG + AI TUTOR TEST")
    print("========================================")

    # --------------------------------------------------
    # 1. Fetch the real YouTube transcript.
    #
    # No Gemini is used here.
    # --------------------------------------------------

    print("\n[1] Fetching YouTube transcript...")

    youtube_service = YouTubeTranscriptService()

    transcript = youtube_service.fetch(
        video_id=VIDEO_ID,
    )

    print(
        f"Language: {transcript.language}"
    )

    print(
        f"Language code: "
        f"{transcript.language_code}"
    )

    print(
        f"Segments: "
        f"{len(transcript.segments)}"
    )

    assert len(transcript.segments) > 0

    # --------------------------------------------------
    # 2. Create the real transcript retriever.
    # --------------------------------------------------

    print("\n[2] Loading transcript retriever...")

    retriever = TranscriptRetriever()

    # --------------------------------------------------
    # 3. Ask a question about the video.
    # --------------------------------------------------

    question = (
        "What is inheritance and why is it used "
        "in object oriented programming?"
    )

    print("\n[3] Question:")
    print(question)

    # --------------------------------------------------
    # 4. Retrieve relevant transcript chunks.
    # --------------------------------------------------

    print("\n[4] Retrieving relevant chunks...")

    retrieval_request = TranscriptRetrievalRequest(
        transcript=transcript,
        question=question,
        top_k=4,
    )

    retrieval_result = retriever.retrieve(
        retrieval_request
    )

    print(
        f"Retrieved chunks: "
        f"{len(retrieval_result.chunks)}"
    )

    assert len(retrieval_result.chunks) > 0

    # --------------------------------------------------
    # 5. Display retrieved context.
    # --------------------------------------------------

    print("\n========================================")
    print("RETRIEVED VIDEO CONTEXT")
    print("========================================")

    for index, chunk in enumerate(
        retrieval_result.chunks,
        start=1,
    ):
        print(
            f"\n--- Retrieved Chunk {index} ---"
        )

        print(
            f"Timestamp: "
            f"[{chunk.start:.2f}s - "
            f"{chunk.end:.2f}s]"
        )

        print(
            f"Distance: "
            f"{chunk.relevance_score:.4f}"
        )

        print(chunk.text[:1000])

    # --------------------------------------------------
    # 6. Create the REAL Gemini client.
    #
    # Only one Gemini request should be made below.
    # --------------------------------------------------

    print("\n[5] Creating Gemini client...")

    gemini_client = GeminiClient()

    # --------------------------------------------------
    # 7. Create the existing AITutor.
    # --------------------------------------------------

    print("\n[6] Creating AI Tutor...")

    tutor = AITutor(
        gemini_client=gemini_client
    )

    # --------------------------------------------------
    # 8. Build TutorRequest.
    #
    # We deliberately do NOT provide the complete
    # transcript.
    #
    # Only the retrieved chunks are supplied.
    # --------------------------------------------------

    tutor_request = TutorRequest(
        topic="Object Oriented Programming",
        question=question,
        video_title="Python OOP Inheritance",
        retrieved_transcript_chunks=(
            retrieval_result.chunks
        ),
    )

    # --------------------------------------------------
    # 9. Ask the tutor.
    #
    # This should make ONE Gemini request.
    # --------------------------------------------------

    print("\n[7] Asking AI Tutor...")

    tutor_response = tutor.answer(
        tutor_request
    )

    # --------------------------------------------------
    # 10. Display answer.
    # --------------------------------------------------

    print("\n========================================")
    print("AI TUTOR ANSWER")
    print("========================================")

    print(tutor_response.answer)

    # --------------------------------------------------
    # 11. Validate response.
    # --------------------------------------------------

    assert tutor_response.answer
    assert tutor_response.answer.strip()

    print("\n========================================")
    print("REAL RAG + AI TUTOR TEST PASSED")
    print("========================================")

    print(
        "\nPipeline:"
    )

    print(
        "YouTube → FAISS Retrieval → "
        "Retrieved Context → AITutor → Gemini"
    )


if __name__ == "__main__":
    main()