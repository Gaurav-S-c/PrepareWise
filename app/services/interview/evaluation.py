from pathlib import Path
from app.services.transcription.whisper import TranscriptionResult

from app.schemas.interview import (
    AnswerEvaluation,
    CandidateAnswer,
)
from app.services.interview.delivery import (
    InterviewDeliveryPipeline,
)
from app.services.interview.substance import (
    InterviewSubstanceAnalyzer,
)


class InterviewAnswerEvaluator:
    """
    Evaluate one complete interview answer.

    Delivery:
        Audio + Video -> Delivery Analysis

    Substance:
        Question + Transcript -> Substance Evaluation

    The evaluator combines both results into AnswerEvaluation.
    """

    def __init__(
        self,
        delivery_pipeline: InterviewDeliveryPipeline,
        substance_analyzer: InterviewSubstanceAnalyzer,
    ):
        self.delivery_pipeline = delivery_pipeline
        self.substance_analyzer = substance_analyzer

    def evaluate(
        self,
        candidate_answer: CandidateAnswer,
        audio_path: str | Path,
        video_path: str | Path,
        transcription: TranscriptionResult | None = None,
    ) -> AnswerEvaluation:
        """
        Evaluate one candidate answer using delivery and substance
        analysis.
        """

        audio_path = Path(audio_path)
        video_path = Path(video_path)

        if not audio_path.exists():
            raise FileNotFoundError(
                f"Audio file not found: {audio_path}"
            )

        if not audio_path.is_file():
            raise ValueError(
                f"Audio path is not a file: {audio_path}"
            )

        if not video_path.exists():
            raise FileNotFoundError(
                f"Video file not found: {video_path}"
            )

        if not video_path.is_file():
            raise ValueError(
                f"Video path is not a file: {video_path}"
            )

        delivery_result = self.delivery_pipeline.analyze(
            audio_path=audio_path,
            video_path=video_path,
            transcription=transcription,
        )

        substance_result = self.substance_analyzer.analyze(
            candidate_answer
        )

        audio_delivery_score = (
            delivery_result.delivery_scores.audio_delivery_score
        )

        visual_delivery_score = (
            delivery_result.delivery_scores.visual_delivery_score
        )

        overall_delivery_score = (
            delivery_result.delivery_scores.overall_delivery_score
        )

        communication_score = (
            self._calculate_communication_score(
                delivery_result,
                substance_result,
            )
        )

        overall_score = (
            overall_delivery_score
            + substance_result.relevance
            + substance_result.correctness
            + substance_result.completeness
            + substance_result.technical_depth
        ) / 5

        return AnswerEvaluation(
            question=candidate_answer.question,
            transcript=candidate_answer.transcript,
            audio_features=delivery_result.audio_features,
            audio_scores=delivery_result.audio_scores,
            vision_features=delivery_result.vision_features,
            vision_scores=delivery_result.vision_scores,
            substance=substance_result,
            audio_delivery_score=audio_delivery_score,
            visual_delivery_score=visual_delivery_score,
            overall_delivery_score=overall_delivery_score,
            communication_score=communication_score,
            overall_score=overall_score,
        )

    @staticmethod
    def _calculate_communication_score(
        delivery_result,
        substance_result,
    ) -> float:
        """
        Calculate a communication score using delivery and
        answer-communication dimensions.

        Delivery contributes:
            - overall delivery

        Substance communication contributes:
            - structure
            - clarity
            - conciseness
            - repetition
            - tangents
        """

        return (
            delivery_result.delivery_scores.overall_delivery_score
            + substance_result.structure
            + substance_result.clarity
            + substance_result.conciseness
            + substance_result.repetition
            + substance_result.tangents
        ) / 6