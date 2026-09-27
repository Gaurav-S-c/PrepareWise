from app.schemas.learning import (
    TranscriptRetrievalRequest,
    TutorRequest,
)

from app.services.llm.client import GeminiClient

from app.services.learning.transcript.service import (
    TranscriptService,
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
    print("REAL VIDEO RAG + AI TUTOR TEST")
    print("========================================")

    # --------------------------------------------------
    # 1. Create Gemini client
    # --------------------------------------------------

    gemini_client = GeminiClient()

    # --------------------------------------------------
    # 2. Create TranscriptService
    # --------------------------------------------------

    transcript_service = TranscriptService(
        gemini_client=gemini_client
    )

    # --------------------------------------------------
    # 3. Fetch only the first 2 minutes
    #
    # YouTube transcript is used first.
    # Since this video is Hindi, only the selected
    # section is translated into English.
    # --------------------------------------------------

    print("\n[1] Fetching video transcript...")
    print(f"Video ID: {VIDEO_ID}")
    print("Section: 0 - 120 seconds")

    transcript = transcript_service.fetch_section(
        video_id=VIDEO_ID,
        start_time=0,
        end_time=120,
    )

    print(
        f"Transcript language: "
        f"{transcript.language}"
    )

    print(
        f"Transcript language code: "
        f"{transcript.language_code}"
    )

    print(
        f"Transcript segments: "
        f"{len(transcript.segments)}"
    )

    assert transcript.language_code == "en"
    assert len(transcript.segments) > 0

    # --------------------------------------------------
    # 4. Create transcript retriever
    #
    # Uses:
    # - HuggingFace embeddings
    # - FAISS
    # --------------------------------------------------

    print("\n[2] Creating transcript retriever...")

    retriever = TranscriptRetriever()

    # --------------------------------------------------
    # 5. Ask a question about the video
    # --------------------------------------------------

    question = (
        "What is inheritance and why is it used "
        "in object oriented programming?"
    )

    print("\n[3] User question:")
    print(question)

    # --------------------------------------------------
    # 6. Create retrieval request
    # --------------------------------------------------

    retrieval_request = TranscriptRetrievalRequest(
        transcript=transcript,
        question=question,
        top_k=4,
    )

    # --------------------------------------------------
    # 7. Retrieve relevant transcript chunks
    # --------------------------------------------------

    print("\n[4] Retrieving relevant transcript chunks...")

    retrieval_result = retriever.retrieve(
        retrieval_request
    )

    print(
        f"Retrieved chunks: "
        f"{len(retrieval_result.chunks)}"
    )

    assert len(retrieval_result.chunks) > 0

    # --------------------------------------------------
    # 8. Display retrieved chunks
    # --------------------------------------------------

    print("\n========================================")
    print("RETRIEVED TRANSCRIPT CONTEXT")
    print("========================================")

    for index, chunk in enumerate(
        retrieval_result.chunks,
        start=1,
    ):
        print(f"\n--- Chunk {index} ---")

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
    # 9. Create the AI Tutor
    # --------------------------------------------------

    print("\n[5] Creating AI Tutor...")

    tutor = AITutor(
        gemini_client=gemini_client
    )

    # --------------------------------------------------
    # 10. Build TutorRequest
    #
    # IMPORTANT:
    #
    # We are NOT sending the entire transcript to the
    # tutor.
    #
    # Only the retrieved chunks are sent.
    # This is the RAG part of the system.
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
    # 11. Generate grounded tutor answer
    # --------------------------------------------------

    print("\n[6] Generating AI Tutor answer...")

    tutor_response = tutor.answer(
        tutor_request
    )

    # --------------------------------------------------
    # 12. Display answer
    # --------------------------------------------------

    print("\n========================================")
    print("AI TUTOR ANSWER")
    print("========================================")

    print(tutor_response.answer)

    # --------------------------------------------------
    # 13. Validate response
    # --------------------------------------------------

    assert tutor_response.answer
    assert tutor_response.answer.strip()

    print("\n========================================")
    print("REAL VIDEO RAG + AI TUTOR TEST PASSED")
    print("========================================")

    print(
        "\nThe complete pipeline worked:"
    )

    print(
        "YouTube → Transcript → English → "
        "FAISS Retrieval → AI Tutor → Gemini"
    )


if __name__ == "__main__":
    main()