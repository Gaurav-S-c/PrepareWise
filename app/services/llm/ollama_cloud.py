import os
from typing import Type, TypeVar

from dotenv import load_dotenv
from ollama import Client
from pydantic import BaseModel

from app.services.llm.base import LLMProvider


load_dotenv()


T = TypeVar("T", bound=BaseModel)


class OllamaCloudClient(LLMProvider):
    """Centralized Ollama Cloud client for PrepareWise."""

    def __init__(self):
        api_key = os.getenv("OLLAMA_API_KEY")

        if not api_key:
            raise ValueError(
                "OLLAMA_API_KEY is not set. "
                "Please add it to the .env file."
            )

        self.client = Client(
            host="https://ollama.com",
            headers={
                "Authorization": f"Bearer {api_key}",
            },
        )

        self.model = os.getenv(
            "OLLAMA_MODEL",
            "gpt-oss:20b-cloud",
        )

    def generate(self, prompt: str) -> str:
        """Generate a normal text response from Ollama Cloud."""

        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        response = self.client.chat(
            model=self.model,
            messages=[
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            stream=False,
        )

        content = response.message.content

        if not content:
            raise RuntimeError(
                "Ollama Cloud returned an empty response."
            )

        return content

    def generate_structured(
        self,
        prompt: str,
        response_schema: Type[T],
    ) -> T:
        """
        Ollama Cloud currently does not support structured
        outputs. This method intentionally raises an error
        so the provider router can fall back to another
        structured-output-capable provider.
        """

        raise NotImplementedError(
            "Ollama Cloud does not currently support "
            "structured outputs."
        )