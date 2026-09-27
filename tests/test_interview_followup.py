from app.schemas.interview import (
    FollowUpRequest,
    FollowUpResponse,
    InterviewQuestion,
    SubstanceEvaluation,
)
from app.services.interview.followup import (
    InterviewFollowUpGenerator,
)
from app.services.llm.router import LLMMode


class FakeLLMRouter:
    """Fake router used to test the follow-up generator."""

    def __init__(self):
        self.called = False
        self.mode = None
        self.prompt = None
        self.response_schema = None

    def generate_structured(
        self,
        mode,
        prompt,
        response_schema,
    ):
        self.called = True
        self.mode = mode
        self.prompt = prompt
        self.response_schema = response_schema

        return FollowUpResponse(
            question=InterviewQuestion(
                question=(
                    "How would you handle versioning and dependency "
                    "consistency when deploying that Dockerized ML application?"
                ),
                category="follow_up",
                topic="Docker deployment",
                difficulty="hard",
                source="jd",
                based_on="Candidate's previous Docker deployment answer",
            )
        )


def create_follow_up_request():
    question = InterviewQuestion(
        question=(
            "Explain how Docker helps deploy "
            "machine learning applications."
        ),
        category="technical",
        topic="Docker",
        difficulty="medium",
        source="jd",
        based_on="Docker deployment requirement",
    )

    evaluation = SubstanceEvaluation(
        relevance=90.0,
        correctness=85.0,
        completeness=80.0,
        technical_depth=88.0,
        structure=90.0,
        evidence_examples=75.0,
        clarity=92.0,
        conciseness=85.0,
        repetition=95.0,
        tangents=90.0,
        strengths=[
        "Clear explanation of Docker",
        "Good understanding of deployment concepts",
        ],
        areas_for_improvement=[
        "Could explain dependency consistency in more depth",
        "Could provide a concrete deployment example",
        ],
        feedback=(
            "Good answer, but it could explain dependency "
            "consistency and deployment considerations in more depth."
        ),
    )

    return FollowUpRequest(
        question=question,
        transcript=(
            "Docker packages the application and its dependencies "
            "into a container so the ML application can run "
            "consistently across environments."
        ),
        evaluation=evaluation,
    )


def test_followup_generator_uses_interview_route():
    router = FakeLLMRouter()

    generator = InterviewFollowUpGenerator(
        llm_router=router
    )

    request = create_follow_up_request()

    result = generator.generate(request)

    assert router.called is True
    assert router.mode == LLMMode.INTERVIEW
    assert result.question.category == "follow_up"


def test_followup_generator_includes_previous_question():
    router = FakeLLMRouter()

    generator = InterviewFollowUpGenerator(
        llm_router=router
    )

    request = create_follow_up_request()

    generator.generate(request)

    assert (
        request.question.question
        in router.prompt
    )


def test_followup_generator_includes_candidate_answer():
    router = FakeLLMRouter()

    generator = InterviewFollowUpGenerator(
        llm_router=router
    )

    request = create_follow_up_request()

    generator.generate(request)

    assert (
        request.transcript
        in router.prompt
    )


def test_followup_generator_includes_evaluation():
    router = FakeLLMRouter()

    generator = InterviewFollowUpGenerator(
        llm_router=router
    )

    request = create_follow_up_request()

    generator.generate(request)

    assert "90.0" in router.prompt
    assert "85.0" in router.prompt
    assert "88.0" in router.prompt
    assert request.evaluation.feedback in router.prompt


def test_followup_generator_returns_expected_schema():
    router = FakeLLMRouter()

    generator = InterviewFollowUpGenerator(
        llm_router=router
    )

    request = create_follow_up_request()

    result = generator.generate(request)

    assert isinstance(
        result,
        FollowUpResponse,
    )

    assert (
        router.response_schema
        is FollowUpResponse
    )


def test_followup_generator_rejects_empty_transcript():
    router = FakeLLMRouter()

    generator = InterviewFollowUpGenerator(
        llm_router=router
    )

    request = create_follow_up_request()

    request.transcript = "   "

    try:
        generator.generate(request)
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert (
            str(exc)
            == "Candidate answer transcript cannot be empty."
        )