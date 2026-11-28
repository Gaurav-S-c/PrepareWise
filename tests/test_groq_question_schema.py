
from app.schemas.interview import QuestionGenerationResponse
from app.services.llm.groq import GroqClient

client = GroqClient()

prompt = """
Return a JSON object containing exactly one interview question.

The question should be about SQL joins.

The response must match the supplied schema.
All fields must be included.

For the question:
- category: technical
- difficulty: easy
- source: jd
- topic: SQL joins
- based_on: SQL requirement
"""

try:
    result = client.generate_structured(
        prompt=prompt,
        response_schema=QuestionGenerationResponse,
    )

    print("\nSUCCESS")
    print(result.model_dump_json(indent=2))

except Exception as exc:
    print("\nFAILED")
    print(type(exc).__name__)
    print(str(exc))
