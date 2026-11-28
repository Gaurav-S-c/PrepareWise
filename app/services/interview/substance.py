from app.schemas.interview import (
    CandidateAnswer,
    SubstanceEvaluation,
)
from app.services.llm.prompts.interview import (
    SUBSTANCE_EVALUATION_PROMPT,
)
from app.services.llm.router import LLMMode, LLMRouter


class InterviewSubstanceAnalyzer:
    """Evaluate the substance and communication quality of an interview answer."""

    def __init__(self, llm_router: LLMRouter):
        self.llm_router = llm_router

    def analyze(
              self,
              candidate_answer: CandidateAnswer,
              ) -> SubstanceEvaluation:
                transcript = candidate_answer.transcript.strip()

                if not transcript:
                    raise ValueError("Candidate answer transcript cannot be empty.")

                question = candidate_answer.question

                prompt = SUBSTANCE_EVALUATION_PROMPT.format(
                    question=question.question,
                    category=question.category,
                    topic=question.topic,
                    difficulty=question.difficulty,
                    transcript=transcript,
                )

                evaluation = self.llm_router.generate_structured(
                    mode=LLMMode.INTERVIEW,
                    prompt=prompt,
                    response_schema=SubstanceEvaluation,
                )

                if not evaluation.feedback:
                    strengths = (
                        "; ".join(evaluation.strengths)
                        if evaluation.strengths
                        else "No significant strengths were demonstrated."
                    )

                    improvements = (
                        "; ".join(evaluation.areas_for_improvement)
                        if evaluation.areas_for_improvement
                        else "No major improvements were identified."
                    )

                    evaluation.feedback = (
                        f"Strengths: {strengths} "
                        f"Areas for improvement: {improvements}"
                    )

                return evaluation