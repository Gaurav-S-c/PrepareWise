from app.schemas.learning import (
    Concept,
    RetrievedTranscriptChunk,
    TutorRequest,
)
from app.services.learning.transcript.retriever import (
    TranscriptRetriever,
)
from app.services.learning.tutor.chatbot import (
    AITutor,
)
from app.services.llm.client import GeminiClient


def main():
    print("\n========== VIDEO TUTOR TEST ==========\n")

    # ---------------------------------------------------------
    # 1. Create a fake transcript
    # ---------------------------------------------------------

    from app.schemas.learning import (
        TranscriptSegment,
        VideoTranscript,
    )

    transcript = VideoTranscript(
        video_id="test_video",
        language="English",
        language_code="en",
        is_generated=False,
        segments=[
            TranscriptSegment(
                text=(
                    "A parent class provides properties and methods "
                    "that can be inherited."
                ),
                start=0.0,
                duration=8.0,
            ),
            TranscriptSegment(
                text=(
                    "A child class is a class that inherits properties "
                    "and methods from a parent class."
                ),
                start=8.0,
                duration=9.0,
            ),
            TranscriptSegment(
                text=(
                    "Inheritance allows a child class to reuse functionality "
                    "from an existing parent class."
                ),
                start=17.0,
                duration=9.0,
            ),
            TranscriptSegment(
                text=(
                    "In Python, inheritance is commonly used to create "
                    "specialized classes from general classes."
                ),
                start=26.0,
                duration=9.0,
            ),
        ],
        full_text=(
            "A parent class provides properties and methods that can be "
            "inherited. A child class is a class that inherits properties "
            "and methods from a parent class. Inheritance allows a child "
            "class to reuse functionality from an existing parent class. "
            "In Python, inheritance is commonly used to create specialized "
            "classes from general classes."
        ),
    )

    # ---------------------------------------------------------
    # 2. Retrieve relevant transcript chunks
    # ---------------------------------------------------------

    retriever = TranscriptRetriever(
        chunk_size=100,
        chunk_overlap=20,
    )

    retrieval_request = {
        "transcript": transcript,
        "question": "What is a child class?",
        "top_k": 2,
    }

    from app.schemas.learning import TranscriptRetrievalRequest

    retrieval_result = retriever.retrieve(
        TranscriptRetrievalRequest(**retrieval_request)
    )

    print(f"Video ID: {retrieval_result.video_id}")
    print(f"Question: {retrieval_result.question}")
    print(
        f"Chunks retrieved: {len(retrieval_result.chunks)}"
    )

    print("\n-----------------------------------")

    for index, chunk in enumerate(
        retrieval_result.chunks,
        start=1,
    ):
        print(f"Result {index}")
        print(f"Chunk index: {chunk.chunk_index}")
        print(
            f"Start: {chunk.start:.2f}s"
        )
        print(
            f"End: {chunk.end:.2f}s"
        )
        print(
            f"Score: {chunk.relevance_score:.4f}"
        )
        print(
            f"Text: {chunk.text}"
        )
        print("-----------------------------------")

    # ---------------------------------------------------------
    # 3. Create Tutor request using retrieved chunks
    # ---------------------------------------------------------

    tutor_request = TutorRequest(
        topic="Python Object Oriented Programming",
        concepts=[
            Concept(
                name="Inheritance",
                description=(
                    "A mechanism where a child class "
                    "inherits properties and methods from "
                    "a parent class."
                ),
            )
        ],
        question="What is a child class?",
        conversation_history=[],
        video_title="Python OOP Inheritance Tutorial",
        transcript=transcript.full_text,
        retrieved_transcript_chunks=retrieval_result.chunks,
    )

    # ---------------------------------------------------------
    # 4. Send retrieved context to the AI Tutor
    # ---------------------------------------------------------

    print("\n========== AI TUTOR ==========\n")
    print("Sending retrieved transcript context to Gemini...\n")

    gemini_client = GeminiClient()
    tutor = AITutor(gemini_client)

    response = tutor.answer(tutor_request)

    print("Tutor Answer:")
    print(response.answer)

    print("\n====================================")


if __name__ == "__main__":
    main()