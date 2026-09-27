from app.schemas.interview import (
    InterviewQuestion,
    QuestionGenerationRequest,
    QuestionGenerationResponse,
)
from app.services.interview.questions import (
    InterviewQuestionGenerator,
)


class FakeLLMRouter:
    def __init__(self, response):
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


def test_question_generator_uses_interview_route():
    response = QuestionGenerationResponse(
        questions=[
            InterviewQuestion(
                question="How would you deploy an ML model using Docker?",
                category="technical",
                topic="Docker",
                difficulty="medium",
                source="jd",
                based_on="Docker deployment requirement",
            )
        ]
    )

    router = FakeLLMRouter(response)
    generator = InterviewQuestionGenerator(router)

    request = QuestionGenerationRequest(
        job_description=(
            "We are looking for an ML engineer with Python "
            "and Docker deployment experience."
        ),
        number_of_questions=1,
    )

    result = generator.generate(request)

    assert len(result.questions) == 1
    assert result.questions[0].source == "jd"
    assert result.questions[0].topic == "Docker"

    assert len(router.calls) == 1
    assert router.calls[0]["mode"].value == "interview"
    assert (
        router.calls[0]["response_schema"]
        is QuestionGenerationResponse
    )


def test_question_generator_accepts_short_role_input():
    response = QuestionGenerationResponse(
        questions=[
            InterviewQuestion(
                question="Explain the difference between supervised "
                "and unsupervised learning.",
                category="role_specific",
                topic="Machine Learning",
                difficulty="easy",
                source="role_based",
                based_on="Machine Learning Intern role",
            )
        ]
    )

    router = FakeLLMRouter(response)
    generator = InterviewQuestionGenerator(router)

    request = QuestionGenerationRequest(
        job_description="Machine Learning Intern",
        number_of_questions=1,
    )

    result = generator.generate(request)

    assert len(result.questions) == 1
    assert result.questions[0].source == "role_based"


def test_question_generator_rejects_empty_input():
    router = FakeLLMRouter(
        QuestionGenerationResponse(questions=[])
    )
    generator = InterviewQuestionGenerator(router)

    request = QuestionGenerationRequest(
        job_description="   ",
        number_of_questions=1,
    )

    try:
        generator.generate(request)
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert "cannot be empty" in str(exc)