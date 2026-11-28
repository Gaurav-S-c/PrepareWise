from app.schemas.interview import (
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)
from app.services.llm.prompts.interview import (
    INTERVIEW_QUESTION_GENERATION_PROMPT,
)
from app.services.llm.router import LLMMode, LLMRouter


class InterviewQuestionGenerator:
    """Generate job-specific interview questions for PrepareWise."""

    def __init__(self, llm_router: LLMRouter):
        self.llm_router = llm_router

    def generate(
        self,
        request: QuestionGenerationRequest,
    ) -> QuestionGenerationResponse:
        """Generate the requested number of tailored interview questions."""

        job_description = request.job_description.strip()

        if not job_description:
            raise ValueError(
                "Job description or job post cannot be empty."
            )

        prompt = INTERVIEW_QUESTION_GENERATION_PROMPT.format(
            job_description=job_description,
            number_of_questions=request.number_of_questions,
        )

        response = self.llm_router.generate_structured(
            mode=LLMMode.INTERVIEW,
            prompt=prompt,
            response_schema=QuestionGenerationResponse,
        )

        # Retry once if the model returns fewer questions than requested.
        if len(response.questions) < request.number_of_questions:
            missing_count = (
                request.number_of_questions - len(response.questions)
            )

            retry_prompt = (
                prompt
                + "\n\nIMPORTANT CORRECTION:\n"
                + f"You returned only {len(response.questions)} questions. "
                + f"You must return exactly {request.number_of_questions}.\n"
                + f"Generate {missing_count} additional distinct questions "
                + "to complete the requested total.\n"
                + "Do not omit any required fields. "
                + "Return the complete response, including all questions."
            )

            response = self.llm_router.generate_structured(
                mode=LLMMode.INTERVIEW,
                prompt=retry_prompt,
                response_schema=QuestionGenerationResponse,
            )

        if len(response.questions) < request.number_of_questions:
            raise ValueError(
                f"Expected {request.number_of_questions} questions, "
                f"but the model returned {len(response.questions)} "
                "even after retrying."
            )

        response.questions = response.questions[
            :request.number_of_questions
        ]

        return response
