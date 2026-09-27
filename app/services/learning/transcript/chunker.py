from app.schemas.learning import (
    TranscriptChunk,
    TranscriptChunkingResult,
    VideoTranscript,
)


class TranscriptChunker:
    """Split a video transcript into manageable timestamped chunks."""

    def __init__(
        self,
        chunk_size: int = 2000,
        chunk_overlap: int = 200,
    ):
        if chunk_size <= 0:
            raise ValueError("chunk_size must be greater than 0.")

        if chunk_overlap < 0:
            raise ValueError("chunk_overlap cannot be negative.")

        if chunk_overlap >= chunk_size:
            raise ValueError(
                "chunk_overlap must be smaller than chunk_size."
            )

        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def chunk(
        self,
        transcript: VideoTranscript,
    ) -> TranscriptChunkingResult:
        """Split transcript segments into overlapping chunks."""

        if not transcript.segments:
            return TranscriptChunkingResult(
                video_id=transcript.video_id,
                chunks=[],
            )

        chunks = []

        current_segments = []
        current_length = 0

        for segment in transcript.segments:
            segment_text = segment.text.strip()

            if not segment_text:
                continue

            segment_length = len(segment_text)

            if (
                current_segments
                and current_length + segment_length > self.chunk_size
            ):
                chunks.append(
                    self._create_chunk(
                        chunk_index=len(chunks),
                        segments=current_segments,
                    )
                )

                overlap_segments = []
                overlap_length = 0

                for previous_segment in reversed(current_segments):
                    if (
                        overlap_length + len(previous_segment.text)
                        > self.chunk_overlap
                    ):
                        break

                    overlap_segments.insert(0, previous_segment)
                    overlap_length += len(previous_segment.text)

                current_segments = overlap_segments
                current_length = overlap_length

            current_segments.append(segment)
            current_length += segment_length

        if current_segments:
            chunks.append(
                self._create_chunk(
                    chunk_index=len(chunks),
                    segments=current_segments,
                )
            )

        return TranscriptChunkingResult(
            video_id=transcript.video_id,
            chunks=chunks,
        )

    @staticmethod
    def _create_chunk(
        chunk_index: int,
        segments,
    ) -> TranscriptChunk:
        text = " ".join(
            segment.text.strip()
            for segment in segments
            if segment.text.strip()
        ).replace("  ", " ")

        start = segments[0].start

        end = (
            segments[-1].start
            + segments[-1].duration
        )

        return TranscriptChunk(
            chunk_index=chunk_index,
            text=text,
            start=start,
            end=end,
        )