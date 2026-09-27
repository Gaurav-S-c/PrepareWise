from app.schemas.interview import (
    CandidateAnswer,
    InterviewQuestion,
    SubstanceEvaluation,
)
from app.services.interview.substance import (
    InterviewSubstanceAnalyzer,
)


class FakeLLMRouter:
    """Fake router used to test the substance analyzer."""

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

        return SubstanceEvaluation(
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
            feedback="Good answer with clear technical reasoning.",
            strengths=[
            "Clear technical explanation",
            "Good understanding of the concept",
            ],
            areas_for_improvement=[
            "Could provide a more concrete example",
            "Could explain the implementation details further",
            ],
        )


def create_candidate_answer():
    question = InterviewQuestion(
        question="Explain how Docker helps deploy machine learning applications.",
        category="technical",
        topic="Docker",
        difficulty="medium",
        source="jd",
        based_on="Docker deployment requirement",
    )

    return CandidateAnswer(
        question=question,
        transcript=(
            "Docker packages the application and its dependencies "
            "into a container so the machine learning application "
            "can run consistently across environments."
        ),
    )


def test_substance_analyzer_uses_interview_route():
    router = FakeLLMRouter()

    analyzer = InterviewSubstanceAnalyzer(
        llm_router=router
    )

    candidate_answer = create_candidate_answer()

    result = analyzer.analyze(candidate_answer)

    assert router.called is True
    assert result.relevance == 90.0
    assert result.correctness == 85.0
    assert result.technical_depth == 88.0


def test_substance_analyzer_includes_question_and_answer():
    router = FakeLLMRouter()

    analyzer = InterviewSubstanceAnalyzer(
        llm_router=router
    )

    candidate_answer = create_candidate_answer()

    analyzer.analyze(candidate_answer)

    assert (
        candidate_answer.question.question
        in router.prompt
    )

    assert (
        candidate_answer.transcript
        in router.prompt
    )


def test_substance_analyzer_returns_expected_schema():
    router = FakeLLMRouter()

    analyzer = InterviewSubstanceAnalyzer(
        llm_router=router
    )

    candidate_answer = create_candidate_answer()

    result = analyzer.analyze(candidate_answer)

    assert isinstance(
        result,
        SubstanceEvaluation,
    )

    assert router.response_schema is SubstanceEvaluation


def test_substance_analyzer_rejects_empty_transcript():
    router = FakeLLMRouter()

    analyzer = InterviewSubstanceAnalyzer(
        llm_router=router
    )

    question = InterviewQuestion(
        question="What is machine learning?",
        category="technical",
        topic="Machine Learning",
        difficulty="easy",
        source="role_based",
        based_on="Machine Learning role",
    )

    class EmptyAnswer:
        pass

    empty_answer = EmptyAnswer()
    empty_answer.question = question
    empty_answer.transcript = "   "

    try:
        analyzer.analyze(empty_answer)
        assert False, "Expected ValueError"
    except ValueError as exc:
        assert (
            str(exc)
            == "Candidate answer transcript cannot be empty."
        )