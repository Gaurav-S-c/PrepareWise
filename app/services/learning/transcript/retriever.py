from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings

from app.schemas.learning import (
    TranscriptRetrievalRequest,
    TranscriptRetrievalResult,
    RetrievedTranscriptChunk,
)
from app.services.learning.transcript.chunker import TranscriptChunker


class TranscriptRetriever:
    """Retrieve the most relevant transcript chunks for a question."""

    def __init__(
        self,
        embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2",
        chunk_size: int = 2000,
        chunk_overlap: int = 200,
    ):
        self.embeddings = HuggingFaceEmbeddings(
            model_name=embedding_model
        )

        self.chunker = TranscriptChunker(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )

    def retrieve(
        self,
        request: TranscriptRetrievalRequest,
    ) -> TranscriptRetrievalResult:

        question = request.question.strip()

        if not question:
            raise ValueError("Question cannot be empty.")

        chunking_result = self.chunker.chunk(
            request.transcript
        )

        if not chunking_result.chunks:
            return TranscriptRetrievalResult(
                video_id=request.transcript.video_id,
                question=question,
                chunks=[],
            )

        documents = []

        for chunk in chunking_result.chunks:
            documents.append(
                {
                    "text": chunk.text,
                    "chunk_index": chunk.chunk_index,
                    "start": chunk.start,
                    "end": chunk.end,
                }
            )

        texts = [
            document["text"]
            for document in documents
        ]

        metadatas = [
            {
                "chunk_index": document["chunk_index"],
                "start": document["start"],
                "end": document["end"],
            }
            for document in documents
        ]

        vectorstore = FAISS.from_texts(
            texts=texts,
            embedding=self.embeddings,
            metadatas=metadatas,
        )

        results = vectorstore.similarity_search_with_score(
            question,
            k=min(request.top_k, len(texts)),
        )

        retrieved_chunks = []

        for document, score in results:
            metadata = document.metadata

            retrieved_chunks.append(
                RetrievedTranscriptChunk(
                    chunk_index=metadata["chunk_index"],
                    text=document.page_content,
                    start=metadata["start"],
                    end=metadata["end"],
                    relevance_score=float(score),
                )
            )

        return TranscriptRetrievalResult(
            video_id=request.transcript.video_id,
            question=question,
            chunks=retrieved_chunks,
        )