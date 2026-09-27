from app.schemas.interview import (
    AnswerEvaluation,
    InterviewFeedback,
    InterviewReport,
    InterviewScores,
    InterviewSummary,
    InterviewSubstanceReport,
    InterviewCommunicationReport,
    InterviewAudioReport,
    InterviewVisualReport,
    InterviewDeliveryReport,
    SubstanceMetrics,
    CommunicationMetrics,
    AudioScores,
    VisionScores,
)
from app.services.interview.feedback import InterviewFeedbackGenerator


class InterviewReportGenerator:
    """Generate the complete candidate-facing interview report."""

    def __init__(
        self,
        feedback_generator: InterviewFeedbackGenerator,
    ):
        self.feedback_generator = feedback_generator

    def generate(
        self,
        evaluations: list[AnswerEvaluation],
    ) -> InterviewReport:
        """
        Generate the complete interview report from all
        completed answer evaluations.

        Numerical scores are calculated deterministically.
        Qualitative feedback is generated separately by the
        feedback generator.
        """

        if not evaluations:
            raise ValueError(
                "At least one answer evaluation is required."
            )

        # ==================================================
        # AGGREGATE SCORES
        # ==================================================

        substance_score = self._calculate_substance_score(
            evaluations
        )

        communication_score = self._calculate_communication_score(
            evaluations
        )

        delivery_score = self._calculate_delivery_score(
            evaluations
        )

        overall_score = self._calculate_overall_score(
            evaluations
        )

        # ==================================================
        # DETAILED REPORT SECTIONS
        # ==================================================

        substance_report = self._build_substance_report(
            evaluations
        )

        communication_report = self._build_communication_report(
            evaluations
        )

        delivery_report = self._build_delivery_report(
            evaluations
        )

        # ==================================================
        # QUALITATIVE FEEDBACK
        # ==================================================

        feedback = self.feedback_generator.generate(
            evaluations
        )

        # ==================================================
        # INTERVIEW SUMMARY
        # ==================================================

        follow_up_count = sum(
            1
            for evaluation in evaluations
            if evaluation.question.category == "follow_up"
        )

        # ==================================================
        # FINAL REPORT
        # ==================================================

        return InterviewReport(
            interview=InterviewSummary(
                questions_answered=len(evaluations),
                follow_ups=follow_up_count,
            ),
            scores=InterviewScores(
                overall=overall_score,
                substance=substance_score,
                communication=communication_score,
                delivery=delivery_score,
            ),
            substance=substance_report,
            communication=communication_report,
            delivery=delivery_report,
            answers=evaluations,
            feedback=feedback,
        )

    # ======================================================
    # AGGREGATE SCORE CALCULATIONS
    # ======================================================

    @staticmethod
    def _calculate_substance_score(
        evaluations: list[AnswerEvaluation],
    ) -> float:
        """
        Calculate the overall substance score.

        Substance score is the average of:
            relevance
            correctness
            completeness
            technical depth
        """

        scores = [
            (
                evaluation.substance.relevance
                + evaluation.substance.correctness
                + evaluation.substance.completeness
                + evaluation.substance.technical_depth
            )
            / 4
            for evaluation in evaluations
        ]

        return sum(scores) / len(scores)

    @staticmethod
    def _calculate_communication_score(
        evaluations: list[AnswerEvaluation],
    ) -> float:
        """Calculate the average communication score."""

        scores = [
            evaluation.communication_score
            for evaluation in evaluations
        ]

        return sum(scores) / len(scores)

    @staticmethod
    def _calculate_delivery_score(
        evaluations: list[AnswerEvaluation],
    ) -> float:
        """
        Calculate the overall delivery score by averaging
        the already-computed overall delivery score from
        each answer evaluation.
        """

        scores = [
            evaluation.overall_delivery_score
            for evaluation in evaluations
        ]

        return sum(scores) / len(scores)

    @staticmethod
    def _calculate_overall_score(
        evaluations: list[AnswerEvaluation],
    ) -> float:
        """Calculate the average overall answer score."""

        scores = [
            evaluation.overall_score
            for evaluation in evaluations
        ]

        return sum(scores) / len(scores)

    # ======================================================
    # SUBSTANCE REPORT
    # ======================================================

    @staticmethod
    def _build_substance_report(
        evaluations: list[AnswerEvaluation],
    ) -> InterviewSubstanceReport:
        """Build the aggregate substance report."""

        return InterviewSubstanceReport(
            score=InterviewReportGenerator._calculate_substance_score(
                evaluations
            ),
            metrics=SubstanceMetrics(
                relevance=InterviewReportGenerator._average(
                    evaluation.substance.relevance
                    for evaluation in evaluations
                ),
                correctness=InterviewReportGenerator._average(
                    evaluation.substance.correctness
                    for evaluation in evaluations
                ),
                completeness=InterviewReportGenerator._average(
                    evaluation.substance.completeness
                    for evaluation in evaluations
                ),
                technical_depth=InterviewReportGenerator._average(
                    evaluation.substance.technical_depth
                    for evaluation in evaluations
                ),
                structure=InterviewReportGenerator._average(
                    evaluation.substance.structure
                    for evaluation in evaluations
                ),
                evidence_examples=InterviewReportGenerator._average(
                    evaluation.substance.evidence_examples
                    for evaluation in evaluations
                ),
                clarity=InterviewReportGenerator._average(
                    evaluation.substance.clarity
                    for evaluation in evaluations
                ),
                conciseness=InterviewReportGenerator._average(
                    evaluation.substance.conciseness
                    for evaluation in evaluations
                ),
                repetition=InterviewReportGenerator._average(
                    evaluation.substance.repetition
                    for evaluation in evaluations
                ),
                tangents=InterviewReportGenerator._average(
                    evaluation.substance.tangents
                    for evaluation in evaluations
                ),
            ),
        )

    # ======================================================
    # COMMUNICATION REPORT
    # ======================================================

    @staticmethod
    def _build_communication_report(
        evaluations: list[AnswerEvaluation],
    ) -> InterviewCommunicationReport:
        """Build the aggregate communication report."""

        return InterviewCommunicationReport(
            score=InterviewReportGenerator._calculate_communication_score(
                evaluations
            ),
            metrics=CommunicationMetrics(
                structure=InterviewReportGenerator._average(
                    evaluation.substance.structure
                    for evaluation in evaluations
                ),
                clarity=InterviewReportGenerator._average(
                    evaluation.substance.clarity
                    for evaluation in evaluations
                ),
                conciseness=InterviewReportGenerator._average(
                    evaluation.substance.conciseness
                    for evaluation in evaluations
                ),
                repetition=InterviewReportGenerator._average(
                    evaluation.substance.repetition
                    for evaluation in evaluations
                ),
                tangents=InterviewReportGenerator._average(
                    evaluation.substance.tangents
                    for evaluation in evaluations
                ),
            ),
        )

    # ======================================================
    # DELIVERY REPORT
    # ======================================================

    @staticmethod
    def _build_delivery_report(
        evaluations: list[AnswerEvaluation],
    ) -> InterviewDeliveryReport:
        """
        Build the aggregate delivery report.

        Audio and visual delivery scores remain separate.
        The overall delivery score is their combined score
        calculated by the delivery pipeline.
        """

        audio_score = InterviewReportGenerator._average(
            evaluation.audio_delivery_score
            for evaluation in evaluations
        )

        visual_score = InterviewReportGenerator._average(
            evaluation.visual_delivery_score
            for evaluation in evaluations
        )

        overall_delivery_score = InterviewReportGenerator._average(
            evaluation.overall_delivery_score
            for evaluation in evaluations
        )

        return InterviewDeliveryReport(
            score=overall_delivery_score,
            audio=InterviewAudioReport(
                score=audio_score,
                metrics=InterviewReportGenerator._average_audio_scores(
                    evaluations
                ),
            ),
            visual=InterviewVisualReport(
                score=visual_score,
                metrics=InterviewReportGenerator._average_visual_scores(
                    evaluations
                ),
            ),
        )

    # ======================================================
    # AUDIO METRICS
    # ======================================================

    @staticmethod
    def _average_audio_scores(
        evaluations: list[AnswerEvaluation],
    ) -> AudioScores:
        """
        Aggregate derived audio scores across all evaluated answers.
        """

        return AudioScores(
            fluency=InterviewReportGenerator._average(
                evaluation.audio_scores.fluency
                for evaluation in evaluations
            ),
            pacing=InterviewReportGenerator._average(
                evaluation.audio_scores.pacing
                for evaluation in evaluations
            ),
            pause_control=InterviewReportGenerator._average(
                evaluation.audio_scores.pause_control
                for evaluation in evaluations
            ),
            filler_control=InterviewReportGenerator._average(
                evaluation.audio_scores.filler_control
                for evaluation in evaluations
            ),
            delivery_score=InterviewReportGenerator._average(
                evaluation.audio_scores.delivery_score
                for evaluation in evaluations
            ),
        )

    # ======================================================
    # VISUAL METRICS
    # ======================================================

    @staticmethod
    def _average_visual_scores(
        evaluations: list[AnswerEvaluation],
    ) -> VisionScores:
        """
        Aggregate derived visual scores across all evaluated answers.
        """

        return VisionScores(
            face_presence=InterviewReportGenerator._average(
                evaluation.vision_scores.face_presence
                for evaluation in evaluations
            ),
            camera_engagement=InterviewReportGenerator._average(
                evaluation.vision_scores.camera_engagement
                for evaluation in evaluations
            ),
            movement_control=InterviewReportGenerator._average(
                evaluation.vision_scores.movement_control
                for evaluation in evaluations
            ),
            visual_delivery_score=InterviewReportGenerator._average(
                evaluation.vision_scores.visual_delivery_score
                for evaluation in evaluations
            ),
        )

    # ======================================================
    # UTILITY
    # ======================================================

    @staticmethod
    def _average(values) -> float:
        """Calculate the arithmetic mean of a collection."""

        values = list(values)

        if not values:
            raise ValueError(
                "Cannot calculate an average from empty values."
            )

        return sum(values) / len(values)