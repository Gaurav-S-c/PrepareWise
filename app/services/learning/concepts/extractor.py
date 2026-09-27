from app.schemas.learning import ConceptExtraction
from app.services.llm.router import LLMMode, LLMRouter
from app.services.llm.prompts.concepts import CONCEPT_EXTRACTION_PROMPT


class ConceptExtractor:
    """Extract learning concepts from a topic using the Learning LLM route."""

    def __init__(self, llm_router: LLMRouter):
        self.llm_router = llm_router

    def extract(self, topic: str) -> ConceptExtraction:
        """Extract important concepts from the given topic."""

        topic = topic.strip()

        if not topic:
            raise ValueError("Topic cannot be empty.")

        prompt = CONCEPT_EXTRACTION_PROMPT.format(
            topic=topic
        )

        return self.llm_router.generate_structured(
            mode=LLMMode.LEARNING,
            prompt=prompt,
            response_schema=ConceptExtraction,
        )