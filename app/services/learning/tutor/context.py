from app.schemas.learning import (
    Concept,
    ConversationMessage,
    RetrievedTranscriptChunk,
)


def build_concepts_context(
    concepts: list[Concept],
) -> str:
    """Convert extracted concepts into readable context."""

    if not concepts:
        return "No extracted concepts are available."

    return "\n".join(
        f"- {concept.name}: {concept.description}"
        for concept in concepts
    )


def build_conversation_context(
    history: list[ConversationMessage],
) -> str:
    """Convert conversation history into readable context."""

    if not history:
        return "No previous conversation."

    messages = []

    for message in history:
        role = message.role.capitalize()
        messages.append(
            f"{role}: {message.content}"
        )

    return "\n".join(messages)


def build_video_context(
    video_title: str | None,
    transcript: str | None,
) -> str:
    """Build optional YouTube video context."""

    if not video_title and not transcript:
        return "No video has been selected."

    parts = []

    if video_title:
        parts.append(
            f"Video title: {video_title}"
        )

    if transcript:
        parts.append(
            "Video transcript:\n"
            f"{transcript}"
        )
    else:
        parts.append(
            "Transcript unavailable."
        )

    return "\n".join(parts)


def build_retrieved_transcript_context(
    chunks: list[RetrievedTranscriptChunk],
) -> str:
    """Build context from transcript chunks retrieved for a question."""

    if not chunks:
        return "No relevant transcript content was found."

    context_parts = []

    for chunk in chunks:
        context_parts.append(
            f"[{chunk.start:.2f}s - {chunk.end:.2f}s]\n"
            f"{chunk.text}"
        )

    return "\n\n".join(context_parts)