from app.schemas.learning import TutorRequest, TutorResponse
from app.services.learning.tutor.context import (
    build_concepts_context,
    build_conversation_context,
    build_retrieved_transcript_context,
    build_video_context,
)
from app.services.llm.router import LLMMode, LLMRouter
from app.services.llm.prompts.tutor import TUTOR_PROMPT


class AITutor:
    """AI Tutor for PrepareWise Learning Mode."""

    def __init__(self, llm_router: LLMRouter):
        self.llm_router = llm_router

    def answer(self, request: TutorRequest) -> TutorResponse:
        """Generate an answer to the learner's question."""

        topic = request.topic.strip()
        question = request.question.strip()

        if not topic:
            raise ValueError("Topic cannot be empty.")

        if not question:
            raise ValueError("Question cannot be empty.")

        concepts = build_concepts_context(
            request.concepts
        )

        conversation_history = build_conversation_context(
            request.conversation_history
        )

        video_information = build_video_context(
            request.video_title,
            request.transcript,
        )

        retrieved_transcript_context = build_retrieved_transcript_context(
            request.retrieved_transcript_chunks
        )

        prompt = TUTOR_PROMPT.format(
            topic=topic,
            concepts=concepts,
            video_information=video_information,
            retrieved_transcript_context=retrieved_transcript_context,
            conversation_history=conversation_history,
            question=question,
        )

        answer = self.llm_router.generate(
            mode=LLMMode.LEARNING,
            prompt=prompt,
        )

        return TutorResponse(
            answer=answer.strip()
        )