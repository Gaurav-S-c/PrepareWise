
from app.schemas.interview import QuestionGenerationRequest
from app.services.interview.questions import InterviewQuestionGenerator
from app.services.llm.groq import GroqClient
from app.services.llm.client import GeminiClient
from app.services.llm.router import LLMRouter

job_description = """
We are looking for a Data Analyst.

Responsibilities:
- Collect, clean, and analyze datasets.
- Write SQL queries using joins, CTEs, and window functions.
- Build dashboards using Power BI, Tableau, or Looker.
- Work with Excel and Google Sheets.
- Apply statistical methods to identify trends.
- Collaborate with teams and communicate insights.
- Use Python or R for data analysis.
- Work with data warehouses and A/B testing.
"""

request = QuestionGenerationRequest(
    job_description=job_description,
    number_of_questions=5,
)

router = LLMRouter(
    gemini=GeminiClient(),
    groq=GroqClient(),
)

generator = InterviewQuestionGenerator(router)

try:
    result = generator.generate(request)

    print("\nSUCCESS")
    print(result.model_dump_json(indent=2))

except Exception as exc:
    print("\nFAILED")
    print(type(exc).__name__)
    print(str(exc))
