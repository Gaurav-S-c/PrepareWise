from pydantic import BaseModel

from app.schemas.learning import ConceptExtraction
from app.services.learning.concepts.extractor import ConceptExtractor
from app.services.llm.router import LLMMode


class FakeRouter:
    def __init__(self, response: ConceptExtraction):
        self.response = response
        self.calls = []

    def generate_structured(
        self,
        mode,
        prompt,
        response_schema,
    ):
        self.calls.append(
            {
                "mode": mode,
                "prompt": prompt,
                "response_schema": response_schema,
            }
        )

        return self.response


def test_concept_extractor_uses_learning_route():
    expected = ConceptExtraction(
        topic="Python OOP",
        concepts=[
            {
                "name": "Classes",
                "description": "Blueprints for creating objects.",
            },
            {
                "name": "Objects",
                "description": "Instances created from classes.",
            },
        ],
    )

    router = FakeRouter(expected)
    extractor = ConceptExtractor(router)

    result = extractor.extract("Python OOP")

    assert result == expected

    assert len(router.calls) == 1

    call = router.calls[0]

    assert call["mode"] == LLMMode.LEARNING
    assert call["response_schema"] == ConceptExtraction
    assert "Python OOP" in call["prompt"]


def test_concept_extractor_rejects_empty_topic():
    expected = ConceptExtraction(
        topic="unused",
        concepts=[],
    )

    router = FakeRouter(expected)
    extractor = ConceptExtractor(router)

    try:
        extractor.extract("   ")
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert str(exc) == "Topic cannot be empty."

    assert len(router.calls) == 0