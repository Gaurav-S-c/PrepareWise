from abc import ABC, abstractmethod
from typing import Type, TypeVar

from pydantic import BaseModel


T = TypeVar("T", bound=BaseModel)


class LLMProvider(ABC):
    """Common interface for all PrepareWise LLM providers."""

    @abstractmethod
    def generate(self, prompt: str) -> str:
        """
        Generate a normal text response.

        Args:
            prompt: Prompt sent to the LLM.

        Returns:
            Generated text response.
        """
        raise NotImplementedError

    @abstractmethod
    def generate_structured(
        self,
        prompt: str,
        response_schema: Type[T],
    ) -> T:
        """
        Generate a structured response validated against
        a Pydantic model.

        Args:
            prompt: Prompt sent to the LLM.
            response_schema: Pydantic model defining the
                expected response structure.

        Returns:
            Validated Pydantic model instance.
        """
        raise NotImplementedError