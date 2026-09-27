from app.schemas.learning import (
    Concept,
    ConversationMessage,
    TutorRequest,
)
from app.services.learning.tutor.chatbot import AITutor
from app.services.llm.client import GeminiClient


def main():
    gemini_client = GeminiClient()
    tutor = AITutor(gemini_client)

    concepts = [
        Concept(
            name="Classes and Objects",
            description=(
                "Classes define the structure and behavior of objects."
            ),
        ),
        Concept(
            name="Inheritance",
            description=(
                "Inheritance allows a class to reuse attributes "
                "and methods from another class."
            ),
        ),
        Concept(
            name="Polymorphism",
            description=(
                "Polymorphism allows different classes to provide "
                "different implementations through a common interface."
            ),
        ),
    ]

    first_request = TutorRequest(
        topic="Python Object Oriented Programming",
        concepts=concepts,
        question="Why do we need inheritance in Python?",
    )

    first_response = tutor.answer(first_request)

    print("\n========== TUTOR RESPONSE 1 ==========")
    print(first_response.answer)

    second_request = TutorRequest(
        topic="Python Object Oriented Programming",
        concepts=concepts,
        question="Can you show me a real Python example?",
        conversation_history=[
            ConversationMessage(
                role="user",
                content="Why do we need inheritance in Python?",
            ),
            ConversationMessage(
                role="assistant",
                content=first_response.answer,
            ),
        ],
    )

    second_response = tutor.answer(second_request)

    print("\n========== TUTOR RESPONSE 2 ==========")
    print(second_response.answer)

    print("\n=======================================")


if __name__ == "__main__":
    main()