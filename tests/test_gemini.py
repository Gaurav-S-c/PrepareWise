from app.services.llm.client import GeminiClient


def main():
    gemini = GeminiClient()

    response = gemini.generate(
        "Explain machine learning in simple terms in 3 sentences."
    )

    print("\n--- Gemini Response ---")
    print(response)
    print("-----------------------\n")


if __name__ == "__main__":
    main()