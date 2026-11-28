from fastapi import APIRouter, Body, Query

from app.schemas.learning import (
    ConceptExtraction,
    Quiz,
    QuizEvaluation,
    QuizEvaluationRequest,
    QuizGenerationRequest,
    TranscriptRequest,
    TranscriptSectionRequest,
    TutorAPIRequest,
    TutorRequest,
    TutorResponse,
    TranscriptRetrievalRequest,
    VideoTranscript,
    YouTubeSearchResult,
)
from app.services.learning.concepts.extractor import ConceptExtractor
from app.services.learning.transcript.service import TranscriptService
from app.services.learning.youtube.search import YouTubeSearchService
from app.services.llm.client import GeminiClient
from app.services.learning.tutor.chatbot import AITutor
from app.services.learning.transcript.retriever import TranscriptRetriever
from app.services.learning.quiz.generator import QuizGenerator
from app.services.learning.quiz.evaluator import QuizEvaluator

from app.services.llm.groq import GroqClient
from app.services.llm.router import LLMRouter

router = APIRouter()

def _create_llm_router() -> LLMRouter:
    return LLMRouter(
        gemini=GeminiClient(),
        groq=GroqClient(),
    )

@router.post(
    "/concepts",
    response_model=ConceptExtraction,
    summary="Extract learning concepts",
    description=(
        "Extract important learning concepts from a job role, job description, "
        "or single learning topic."
    ),
)
def extract_concepts(
    topic: str = Body(..., embed=True),
) -> ConceptExtraction:
    """Extract learning concepts from the provided topic."""

    llm_router = _create_llm_router()
    extractor = ConceptExtractor(llm_router)

    return extractor.extract(topic)


@router.get(
    "/youtube/search",
    response_model=YouTubeSearchResult,
    summary="Search YouTube learning videos",
    description=(
        "Search for embeddable YouTube learning videos using a topic, "
        "concept, or other learning query."
    ),
)
def search_youtube(
    query: str = Query(..., min_length=1),
    max_results: int = Query(default=5, ge=1, le=10),
) -> YouTubeSearchResult:
    """Search YouTube for learning videos."""

    youtube_service = YouTubeSearchService()

    return youtube_service.search(
        query=query,
        max_results=max_results,
    )


@router.post(
    "/transcript",
    response_model=VideoTranscript,
    summary="Fetch video transcript",
    description=(
        "Fetch the available transcript for a YouTube video and "
        "return it in a structured format."
    ),
)
def fetch_transcript(
    request: TranscriptRequest,
) -> VideoTranscript:
    """Fetch a full transcript for a YouTube video."""

    gemini_client = GeminiClient()
    llm_router = _create_llm_router()

    transcript_service = TranscriptService(
        gemini_client=gemini_client,
        llm_router=llm_router,
    )

    return transcript_service.fetch_full(
        video_id=request.video_id,
        languages=request.languages,
    )

@router.post(
    "/transcript/section",
    response_model=VideoTranscript,
    summary="Fetch transcript for a video section",
    description=(
        "Fetch the transcript for a specific section of a YouTube video. "
        "Sections are limited to a maximum of 15 minutes."
    ),
)
def fetch_transcript_section(
    request: TranscriptSectionRequest,
) -> VideoTranscript:
    """Fetch a transcript for a specific video section."""

    gemini_client = GeminiClient()
    llm_router = _create_llm_router()

    transcript_service = TranscriptService(
        gemini_client=gemini_client,
        llm_router=llm_router,
    )

    return transcript_service.fetch_section(
        video_id=request.video_id,
        start_time=request.start_time,
        end_time=request.end_time,
        languages=request.languages,
    )

@router.post(
    "/tutor",
    response_model=TutorResponse,
    summary="Ask the Learning Hub AI Tutor",
    description=(
        "Answer a learner's question using the selected topic and concepts. "
        "If a video transcript is provided, relevant transcript content is "
        "retrieved and used to ground the answer. If no transcript is "
        "available, the tutor answers using the topic and concepts."
    ),
)
def ask_tutor(
    request: TutorAPIRequest,
) -> TutorResponse:
    """Answer a learner question using transcript RAG when available."""

    retrieved_chunks = []

    if request.transcript is not None:
        retriever = TranscriptRetriever()

        retrieval_request = TranscriptRetrievalRequest(
            transcript=request.transcript,
            question=request.question,
            top_k=4,
        )

        retrieval_result = retriever.retrieve(
            retrieval_request
        )

        retrieved_chunks = retrieval_result.chunks

    tutor_request = TutorRequest(
        topic=request.topic,
        concepts=request.concepts,
        question=request.question,
        conversation_history=request.conversation_history,
        video_title=request.video_title,
        transcript=(
            request.transcript.full_text
            if request.transcript is not None
            else None
        ),
        retrieved_transcript_chunks=retrieved_chunks,
    )

    llm_router = _create_llm_router()
    tutor = AITutor(llm_router)

    return tutor.answer(tutor_request)

@router.post(
    "/quiz",
    response_model=Quiz,
    summary="Generate a learning quiz",
    description=(
        "Generate a multiple-choice quiz for a topic or concept. "
        "When source_type is 'transcript', questions are generated "
        "only from the provided transcript context. When source_type "
        "is 'generic', questions are generated from the topic and "
        "concept without transcript grounding."
    ),
)
def generate_quiz(
    request: QuizGenerationRequest,
) -> Quiz:
    """Generate a quiz using the requested source type."""

    llm_router = _create_llm_router()
    quiz_generator = QuizGenerator(llm_router)

    return quiz_generator.generate(request)

@router.post(
    "/quiz/evaluate",
    response_model=QuizEvaluation,
    summary="Evaluate a completed learning quiz",
    description=(
        "Evaluate the learner's submitted answers and return the score, "
        "percentage, and question-by-question results."
    ),
)
def evaluate_quiz(
    request: QuizEvaluationRequest,
) -> QuizEvaluation:
    """Evaluate the learner's answers for a generated quiz."""

    evaluator = QuizEvaluator()

    return evaluator.evaluate(request)