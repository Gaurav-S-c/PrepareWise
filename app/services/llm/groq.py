import os
from typing import Type, TypeVar

from dotenv import load_dotenv
from groq import Groq
from pydantic import BaseModel

from app.services.llm.base import LLMProvider


load_dotenv()


T = TypeVar("T", bound=BaseModel)


class GroqClient(LLMProvider):
    """Centralized Groq API client for PrepareWise."""

    def __init__(self):
        api_key = os.getenv("GROQ_API_KEY")

        if not api_key:
            raise ValueError(
                "GROQ_API_KEY is not set. "
                "Please add it to the .env file."
            )

        self.client = Groq(api_key=api_key)

        self.model = os.getenv(
            "GROQ_MODEL",
            "openai/gpt-oss-20b",
        )

    def generate(self, prompt: str) -> str:
        """Generate a normal text response from Groq."""

        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
        )

        content = response.choices[0].message.content

        if not content:
            raise RuntimeError(
                "Groq returned an empty response."
            )

        return content

    def generate_structured(
        self,
        prompt: str,
        response_schema: Type[T],
    ) -> T:
        """
        Generate a structured response and validate it
        against the provided Pydantic model.

        Retry once when Groq returns invalid structured JSON.
        """

        if not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        schema = response_schema.model_json_schema()
        self._make_schema_strict(schema)

        def request_structured_response(current_prompt: str):
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "user",
                        "content": current_prompt,
                    }
                ],
                response_format={
                    "type": "json_schema",
                    "json_schema": {
                        "name": response_schema.__name__,
                        "schema": schema,
                        "strict": True,
                    },
                },
            )

            content = response.choices[0].message.content

            if not content:
                raise RuntimeError(
                    "Groq returned an empty response."
                )

            return response_schema.model_validate_json(content)

        try:
            return request_structured_response(prompt)

        except Exception as first_error:
            error_message = str(first_error).lower()

            retryable = any(
                error in error_message
                for error in (
                    "json_validate_failed",
                    "output_parse_failed",
                    "validation error",
                    "validationerror",
                    "generated json does not match expected schema",
                )
            )

            if not retryable:
                raise

            retry_prompt = (
                prompt
                + "\n\nIMPORTANT CORRECTION:\n"
                + "Your previous response did not satisfy the required "
                + "JSON schema. Generate the complete response again. "
                + "Include EVERY required property exactly as defined "
                + "in the schema. Do not omit any field, including "
                + "'feedback'. Return only valid JSON."
            )

            try:
                return request_structured_response(retry_prompt)

            except Exception as retry_error:
                raise RuntimeError(
                    "Groq structured generation failed after one retry. "
                    f"First error: {first_error}. "
                    f"Retry error: {retry_error}"
                ) from retry_error


    @staticmethod
    def _make_schema_strict(schema: dict) -> None:
        """
        Make a Pydantic JSON schema compatible with Groq's
        strict structured-output requirements.
        """

        if isinstance(schema, dict):
            if schema.get("type") == "object":
                schema["additionalProperties"] = False

            for value in schema.values():
                if isinstance(value, dict):
                    GroqClient._make_schema_strict(value)
                elif isinstance(value, list):
                    for item in value:
                        if isinstance(item, dict):
                            GroqClient._make_schema_strict(item)