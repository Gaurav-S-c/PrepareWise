from app.schemas.learning import TranscriptSegment, VideoTranscript
from app.services.learning.transcript.translator import EnglishTranscriptTranslator


class FakeGeminiClient:
    """
    Fake Gemini client used for testing the translator
    without making real Gemini API requests.
    """

    def __init__(self):
        self.calls = []

    def generate(self, prompt: str) -> str:
        """
        Simulate Gemini's translation response.

        The real translator sends each batch like:

        SEGMENT 0:
        text

        SEGMENT 1:
        text
        """

        self.calls.append(prompt)

        translations = []

        lines = prompt.splitlines()

        i = 0

        while i < len(lines):
            line = lines[i].strip()

            if line.startswith("SEGMENT ") and line.endswith(":"):
                segment_number = line[
                    len("SEGMENT "):-1
                ].strip()

                if segment_number.isdigit():
                    if i + 1 < len(lines):
                        original_text = lines[i + 1].strip()

                        if original_text:
                            translations.append(
                                f"SEGMENT {segment_number}: "
                                f"English translation of {original_text}"
                            )

                        i += 2
                        continue

            i += 1

        return "\n".join(translations)


def create_test_transcript():
    """Create a fake non-English transcript for testing."""

    segments = [
        TranscriptSegment(
            text="Python is an object oriented programming language.",
            start=0.0,
            duration=3.0,
        ),
        TranscriptSegment(
            text="Classes are used to create objects.",
            start=3.0,
            duration=3.0,
        ),
        TranscriptSegment(
            text="An object contains data and behavior.",
            start=6.0,
            duration=3.0,
        ),
        TranscriptSegment(
            text="Inheritance allows one class to reuse another class.",
            start=9.0,
            duration=4.0,
        ),
        TranscriptSegment(
            text="A child class can inherit methods from a parent class.",
            start=13.0,
            duration=4.0,
        ),
        TranscriptSegment(
            text="Polymorphism allows the same interface to behave differently.",
            start=17.0,
            duration=4.0,
        ),
    ]

    return VideoTranscript(
        video_id="test_video",
        language="Hindi",
        language_code="hi",
        is_generated=True,
        segments=segments,
        full_text=" ".join(
            segment.text
            for segment in segments
        ),
    )


def main():
    # --------------------------------------------------
    # Create fake Gemini client.
    # This makes ZERO real Gemini API requests.
    # --------------------------------------------------

    fake_gemini = FakeGeminiClient()

    # --------------------------------------------------
    # Six segments with batch_size=5:
    #
    # Batch 1 -> 5 segments
    # Batch 2 -> 1 segment
    # --------------------------------------------------

    translator = EnglishTranscriptTranslator(
        gemini_client=fake_gemini,
        batch_size=5,
    )

    transcript = create_test_transcript()

    result = translator.translate(transcript)

    # --------------------------------------------------
    # Display results.
    # --------------------------------------------------

    print("\n===== TRANSLATOR MOCK TEST =====")

    print(
        f"Gemini calls made: "
        f"{len(fake_gemini.calls)}"
    )

    print(
        f"Input segments: "
        f"{len(transcript.segments)}"
    )

    print(
        f"Output segments: "
        f"{len(result.segments)}"
    )

    print(
        f"Output language: "
        f"{result.language}"
    )

    print(
        f"Output language code: "
        f"{result.language_code}"
    )

    print("\nTranslated segments:")

    for segment in result.segments:
        end_time = (
            segment.start +
            segment.duration
        )

        print(
            f"[{segment.start:.2f}s - "
            f"{end_time:.2f}s] "
            f"{segment.text}"
        )

    # --------------------------------------------------
    # Assertions
    # --------------------------------------------------

    # 6 segments / batch size 5 = 2 Gemini calls.
    assert len(fake_gemini.calls) == 2

    # Every input segment must have one output segment.
    assert len(result.segments) == 6

    # Result should be English.
    assert result.language == "English"
    assert result.language_code == "en"

    # --------------------------------------------------
    # Verify timestamps and durations were preserved.
    # --------------------------------------------------

    for original, translated in zip(
        transcript.segments,
        result.segments,
    ):
        assert original.start == translated.start
        assert original.duration == translated.duration

    # --------------------------------------------------
    # Verify first batch contains 5 segments.
    # --------------------------------------------------

    first_prompt = fake_gemini.calls[0]

    assert "SEGMENT 0:" in first_prompt
    assert "SEGMENT 1:" in first_prompt
    assert "SEGMENT 2:" in first_prompt
    assert "SEGMENT 3:" in first_prompt
    assert "SEGMENT 4:" in first_prompt

    # --------------------------------------------------
    # Verify second batch contains exactly one segment.
    #
    # IMPORTANT:
    # _translate_batch() enumerates each batch from zero.
    # Therefore the second batch also starts at SEGMENT 0.
    # --------------------------------------------------

    second_prompt = fake_gemini.calls[1]

    assert "SEGMENT 0:" in second_prompt

    # The second batch should not contain segments 1-4.
    assert "SEGMENT 1:" not in second_prompt
    assert "SEGMENT 2:" not in second_prompt
    assert "SEGMENT 3:" not in second_prompt
    assert "SEGMENT 4:" not in second_prompt

    # --------------------------------------------------
    # Verify translated text exists.
    # --------------------------------------------------

    for segment in result.segments:
        assert segment.text

    # --------------------------------------------------
    # Final result.
    # --------------------------------------------------

    print("\nAll translator mock tests passed.")
    print("No Gemini API request was made.")


if __name__ == "__main__":
    main()