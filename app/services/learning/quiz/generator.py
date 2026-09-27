from app.schemas.learning import Quiz, QuizGenerationRequest
from app.services.llm.router import LLMMode, LLMRouter
from app.services.llm.prompts.quiz import QUIZ_GENERATION_PROMPT


class QuizGenerator:
    """Generate quizzes for PrepareWise Learning Mode."""

    def __init__(self, llm_router: LLMRouter):
        self.llm_router = llm_router

    def generate(self, request: QuizGenerationRequest) -> Quiz:
        """Generate a structured quiz."""

        topic = request.topic.strip()

        if not topic:
            raise ValueError("Topic cannot be empty.")

        concept = (
            request.concept.strip()
            if request.concept
            else "No specific concept selected."
        )

        context = (
            request.context.strip()
            if request.context
            else "No additional source context provided."
        )

        if request.source_type == "transcript" and not request.context:
            raise ValueError(
                "Transcript source type requires transcript context."
            )

        prompt = QUIZ_GENERATION_PROMPT.format(
            topic=topic,
            concept=concept,
            source_type=request.source_type,
            context=context,
            number_of_questions=request.number_of_questions,
        )

        return self.llm_router.generate_structured(
            mode=LLMMode.LEARNING,
            prompt=prompt,
            response_schema=Quiz,
        )