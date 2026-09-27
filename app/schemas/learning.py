from typing import Literal

from pydantic import BaseModel, Field


class Concept(BaseModel):
    """Represents one learning concept."""

    name: str = Field(
        description="Name of the concept."
    )

    description: str = Field(
        description="Short explanation of what the concept covers."
    )


class ConceptExtraction(BaseModel):
    """Structured result produced by concept extraction."""

    topic: str = Field(
        description="The main topic or subject being studied."
    )

    concepts: list[Concept] = Field(
        description="Important concepts that should be learned for the topic."
    )


class ConversationMessage(BaseModel):
    """Represents one message in the tutor conversation."""

    role: str = Field(
        description="Role of the message: user or assistant."
    )

    content: str = Field(
        description="Content of the conversation message."
    )


class TranscriptSegment(BaseModel):
    """Represents one timestamped transcript segment."""

    text: str = Field(
        description="Transcript text for this segment."
    )

    start: float = Field(
        description="Start time of the segment in seconds."
    )

    duration: float = Field(
        description="Duration of the segment in seconds."
    )


class VideoTranscript(BaseModel):
    """Represents the complete transcript of a YouTube video."""

    video_id: str = Field(
        description="YouTube video ID."
    )

    language: str = Field(
        description="Transcript language."
    )

    language_code: str = Field(
        description="Transcript language code."
    )

    is_generated: bool = Field(
        description="Whether the transcript was automatically generated."
    )

    segments: list[TranscriptSegment] = Field(
        description="Timestamped transcript segments."
    )

    full_text: str = Field(
        description="Complete transcript text."
    )

class TranscriptRequest(BaseModel):
    """Input required to fetch a video's transcript."""

    video_id: str = Field(
        description="YouTube video ID."
    )

    languages: list[str] | None = Field(
        default=None,
        description=(
            "Optional preferred transcript language codes, "
            "for example ['en', 'hi']."
        )
    )

class TranscriptSectionRequest(BaseModel):
    """Input required to fetch a transcript for a video section."""

    video_id: str = Field(
        description="YouTube video ID."
    )

    start_time: float = Field(
        ge=0,
        description="Start time of the requested section in seconds."
    )

    end_time: float = Field(
        description="End time of the requested section in seconds."
    )

    languages: list[str] | None = Field(
        default=None,
        description=(
            "Optional preferred transcript language codes, "
            "for example ['en', 'hi']."
        )
    )


class TranscriptChunk(BaseModel):
    """Represents one chunk of a video transcript."""

    chunk_index: int = Field(
        description="Zero-based index of the transcript chunk."
    )

    text: str = Field(
        description="Text contained in the transcript chunk."
    )

    start: float = Field(
        description="Start timestamp of the chunk in seconds."
    )

    end: float = Field(
        description="End timestamp of the chunk in seconds."
    )


class TranscriptChunkingResult(BaseModel):
    """Result produced after chunking a video transcript."""

    video_id: str = Field(
        description="YouTube video ID."
    )

    chunks: list[TranscriptChunk] = Field(
        description="Timestamped transcript chunks."
    )


class TranscriptRetrievalRequest(BaseModel):
    """Input required to retrieve relevant transcript chunks."""

    transcript: VideoTranscript = Field(
        description="Video transcript to search."
    )

    question: str = Field(
        description="Learner's question."
    )

    top_k: int = Field(
        default=4,
        ge=1,
        le=10,
        description="Number of relevant transcript chunks to retrieve."
    )


class RetrievedTranscriptChunk(BaseModel):
    """Represents a transcript chunk retrieved for a question."""

    chunk_index: int = Field(
        description="Index of the retrieved transcript chunk."
    )

    text: str = Field(
        description="Retrieved transcript text."
    )

    start: float = Field(
        description="Start timestamp in seconds."
    )

    end: float = Field(
        description="End timestamp in seconds."
    )

    relevance_score: float = Field(
        description="Similarity score for the retrieved chunk."
    )


class TranscriptRetrievalResult(BaseModel):
    """Result containing transcript chunks relevant to a question."""

    video_id: str = Field(
        description="YouTube video ID."
    )

    question: str = Field(
        description="Learner's question."
    )

    chunks: list[RetrievedTranscriptChunk] = Field(
        description="Most relevant transcript chunks."
    )


class TutorRequest(BaseModel):
    """Input required by the AI Tutor."""

    topic: str = Field(
        description="Main learning topic."
    )

    concepts: list[Concept] = Field(
        default_factory=list,
        description="Concepts extracted for the learning topic."
    )

    question: str = Field(
        description="Current question from the learner."
    )

    conversation_history: list[ConversationMessage] = Field(
        default_factory=list,
        description="Previous messages in the tutor conversation."
    )

    video_title: str | None = Field(
        default=None,
        description="Optional YouTube video title."
    )

    transcript: str | None = Field(
        default=None,
        description="Optional transcript of the selected video."
    )

    retrieved_transcript_chunks: list[RetrievedTranscriptChunk] = Field(
        default_factory=list,
        description=(
            "Relevant transcript chunks retrieved for the learner's question."
        )
    )

class TutorAPIRequest(BaseModel):
    """Input required by the Learning Hub AI Tutor endpoint."""

    topic: str = Field(
        description="Main learning topic."
    )

    concepts: list[Concept] = Field(
        default_factory=list,
        description="Concepts extracted for the learning topic."
    )

    question: str = Field(
        description="Current question from the learner."
    )

    conversation_history: list[ConversationMessage] = Field(
        default_factory=list,
        description="Previous messages in the tutor conversation."
    )

    video_title: str | None = Field(
        default=None,
        description="Optional title of the selected YouTube video."
    )

    transcript: VideoTranscript | None = Field(
        default=None,
        description=(
            "Optional transcript of the selected video. "
            "If provided, relevant transcript content will be retrieved "
            "before generating the answer."
        )
    )


class TutorResponse(BaseModel):
    """Response generated by the AI Tutor."""

    answer: str = Field(
        description="Tutor's answer to the learner."
    )


class QuizQuestion(BaseModel):
    """Represents one multiple-choice quiz question."""

    question: str = Field(
        description="The quiz question."
    )

    options: list[str] = Field(
        description="Four possible answer options."
    )

    correct_answer: str = Field(
        description="The correct answer. Must exactly match one of the options."
    )

    explanation: str = Field(
        description="Explanation of why the correct answer is correct."
    )


class Quiz(BaseModel):
    """Represents a generated quiz."""

    topic: str = Field(
        description="Topic covered by the quiz."
    )

    questions: list[QuizQuestion] = Field(
        description="List of multiple-choice questions."
    )


class QuizGenerationRequest(BaseModel):
    """Input required to generate a quiz."""

    topic: str = Field(
        description="Main learning topic."
    )

    concept: str | None = Field(
        default=None,
        description="Optional specific concept to focus the quiz on."
    )

    context: str | None = Field(
        default=None,
        description=(
            "Optional source context, such as a full video transcript "
            "or a selected transcript section."
        )
    )

    source_type: Literal["generic", "transcript"] = Field(
        default="generic",
        description=(
            "Source used for quiz generation. "
            "'transcript' means questions must be based only on the "
            "provided transcript context. "
            "'generic' means questions may be generated from the topic "
            "and concept without transcript grounding."
        )
    )

    number_of_questions: int = Field(
        default=5,
        ge=1,
        le=10,
        description="Number of questions to generate."
    )

class QuizAnswer(BaseModel):
    """Represents the user's answer to one quiz question."""

    question_index: int = Field(
        ge=0,
        description="Zero-based index of the question."
    )

    selected_answer: str = Field(
        description="Answer selected by the learner."
    )


class QuizQuestionResult(BaseModel):
    """Evaluation result for one quiz question."""

    question_index: int = Field(
        ge=0,
        description="Zero-based index of the question."
    )

    question: str = Field(
        description="The quiz question."
    )

    selected_answer: str | None = Field(
        description="Answer selected by the learner."
    )

    correct_answer: str = Field(
        description="Correct answer."
    )

    is_correct: bool = Field(
        description="Whether the learner answered correctly."
    )

    explanation: str = Field(
        description="Explanation of the correct answer."
    )


class QuizEvaluationRequest(BaseModel):
    """Input required to evaluate a completed quiz."""

    quiz: Quiz = Field(
        description="The generated quiz."
    )

    answers: list[QuizAnswer] = Field(
        description="Answers submitted by the learner."
    )


class QuizEvaluation(BaseModel):
    """Overall result of quiz evaluation."""

    score: int = Field(
        description="Number of correctly answered questions."
    )

    total_questions: int = Field(
        description="Total number of questions."
    )

    percentage: float = Field(
        description="Quiz score as a percentage."
    )

    results: list[QuizQuestionResult] = Field(
        description="Question-by-question evaluation results."
    )


class YouTubeVideo(BaseModel):
    """Represents a YouTube learning video."""

    video_id: str = Field(
        description="Unique YouTube video ID."
    )

    title: str = Field(
        description="Title of the YouTube video."
    )

    description: str = Field(
        description="Description of the video."
    )

    channel_title: str = Field(
        description="Name of the YouTube channel."
    )

    thumbnail_url: str = Field(
        description="Thumbnail image URL."
    )

    embed_url: str = Field(
        description="URL used to embed the video."
    )


class YouTubeSearchResult(BaseModel):
    """Structured result of a YouTube video search."""

    query: str = Field(
        description="Search query used to find videos."
    )

    videos: list[YouTubeVideo] = Field(
        description="YouTube videos matching the query."
    )

