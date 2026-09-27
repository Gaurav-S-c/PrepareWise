from app.services.llm.client import GeminiClient
from app.services.learning.concepts.extractor import ConceptExtractor


def main():
    gemini_client = GeminiClient()
    extractor = ConceptExtractor(gemini_client)

    result = extractor.extract(
        "Python Object Oriented Programming"
    )

    print("\n========== CONCEPT EXTRACTION ==========")
    print(f"\nTopic: {result.topic}")

    print("\nConcepts:")

    for index, concept in enumerate(result.concepts, start=1):
        print(f"\n{index}. {concept.name}")
        print(f"   {concept.description}")

    print("\n========================================")


if __name__ == "__main__":
    main()