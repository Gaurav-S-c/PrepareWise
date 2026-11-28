from app.schemas.learning import (
    Concept,
    ConversationMessage,
    RetrievedTranscriptChunk,
)


def build_concepts_context(
    concepts: list[Concept],
) -> str:
    """Build a bounded list of extracted concepts."""

    if not concepts:
        return "No extracted concepts are available."

    lines = []
    remaining_chars = 1500

    for concept in concepts:
        line = f"- {concept.name}: {concept.description}"

        if remaining_chars <= 0:
            break

        line = line[:remaining_chars]
        lines.append(line)
        remaining_chars -= len(line) + 1

    return "\n".join(lines)



def build_conversation_context(
    history: list[ConversationMessage],
) -> str:
    """Keep only recent messages and limit their combined size."""

    if not history:
        return "No previous conversation."

    recent_messages = history[-4:]
    messages = []
    remaining_chars = 2000

    for message in reversed(recent_messages):
        role = message.role.capitalize()
        content = message.content.strip()

        prefix = f"{role}: "
        available = remaining_chars - len(prefix)

        if available <= 0:
            break

        content = content[-available:]
        formatted = f"{prefix}{content}"

        messages.append(formatted)
        remaining_chars -= len(formatted)

    messages.reverse()
    return "\n".join(messages) or "No previous conversation."


def build_video_context(
    video_title: str | None,
    transcript: str | None,
) -> str:
    """Build bounded YouTube video context."""

    if not video_title and not transcript:
        return "No video has been selected."

    parts = []

    if video_title:
        parts.append(f"Video title: {video_title[:300]}")

    if transcript:
        # Limit transcript size to avoid oversized LLM requests.
        transcript_excerpt = transcript[:3000]
        parts.append(
            "Video transcript excerpt:\n"
            f"{transcript_excerpt}"
        )
    else:
        parts.append("Transcript unavailable.")

    return "\n".join(parts)



def build_retrieved_transcript_context(
    chunks: list[RetrievedTranscriptChunk],
) -> str:
    """Build bounded context from relevant transcript chunks."""

    if not chunks:
        return "No relevant transcript content was found."

    context_parts = []
    remaining_chars = 2500

    for chunk in chunks:
        if remaining_chars <= 0:
            break

        part = (
            f"[{chunk.start:.2f}s - {chunk.end:.2f}s]\n"
            f"{chunk.text}"
        )

        part = part[:remaining_chars]
        context_parts.append(part)
        remaining_chars -= len(part) + 2

    return "\n\n".join(context_parts)