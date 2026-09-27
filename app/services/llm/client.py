import os
from typing import Type, TypeVar

from dotenv import load_dotenv
from google import genai
from google.genai import types
from pydantic import BaseModel

from app.services.llm.base import LLMProvider


load_dotenv()


T = TypeVar("T", bound=BaseModel)


class GeminiClient(LLMProvider):
    """Centralized Gemini API client for PrepareWise."""

    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY")

        if not api_key:
            raise ValueError(
                "GEMINI_API_KEY is not set. "
                "Please add it to the .env file."
            )

        self.client = genai.Client(api_key=api_key)
        self.model = os.getenv(
            "GEMINI_MODEL",
            "gemini-3.5-flash",
        )

    def generate(self, prompt: str) -> str:
        """Generate a normal text response from Gemini."""

        response = self.client.models.generate_content(
            model=self.model,
            contents=prompt,
        )

        if not response.text:
            raise RuntimeError(
                "Gemini returned an empty response."
            )

        return response.text

    def generate_structured(
        self,
        prompt: str,
        response_schema: Type[T],
    ) -> T:
        """
        Generate a structured response and validate it
        against the provided Pydantic model.
        """

        response = self.client.models.generate_content(
            model=self.model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=response_schema,
            ),
        )

        if not response.text:
            raise RuntimeError(
                "Gemini returned an empty response."
            )

        return response_schema.model_validate_json(
            response.text
        )

    def generate_from_youtube(
        self,
        youtube_url: str,
        prompt: str,
    ) -> str:
        """
        Generate a response using a public YouTube video
        as Gemini video input.
        """

        if not youtube_url.strip():
            raise ValueError(
                "YouTube URL cannot be empty."
            )

        if not prompt.strip():
            raise ValueError(
                "Prompt cannot be empty."
            )

        response = self.client.models.generate_content(
            model=self.model,
            contents=[
                types.Part(
                    file_data=types.FileData(
                        file_uri=youtube_url
                    )
                ),
                types.Part(
                    text=prompt
                ),
            ],
        )

        if not response.text:
            raise RuntimeError(
                "Gemini returned an empty response."
            )

        return response.text