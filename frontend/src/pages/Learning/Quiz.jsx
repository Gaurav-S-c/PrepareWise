
import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  LoaderCircle,
  Send,
} from "lucide-react";
import { learningApi } from "../../services/LearningApi";
import { learningRepository } from "../../services/learningRepository";

export default function Quiz() {
  const navigate = useNavigate();
  const location = useLocation();
  const { topicId } = useParams();

  const initial = location.state || {};

  const [topic, setTopic] = useState(
    initial.topic || topicId?.replaceAll("-", " ") || ""
  );
  const [concept, setConcept] = useState(initial.concept || "");
  const [sourceType, setSourceType] = useState(
    initial.sourceType === "transcript" && initial.context
      ? "transcript"
      : "generic"
  );
  const [numberOfQuestions, setNumberOfQuestions] = useState(5);
  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleGenerateQuiz(event) {
    event.preventDefault();
    setError("");

    if (!topic.trim()) {
      setError("Enter a topic before generating your quiz.");
      return;
    }

    if (sourceType === "transcript" && !initial.context) {
      setError(
        "No transcript context is available. Choose topic-based questions instead."
      );
      return;
    }

    setLoading(true);

    try {
      const generatedQuiz = await learningApi.generateQuiz({
        topic: topic.trim(),
        concept: concept.trim() || undefined,
        context:
          sourceType === "transcript" ? initial.context : undefined,
        sourceType,
        numberOfQuestions,
      });

      if (
        !generatedQuiz?.questions ||
        generatedQuiz.questions.length === 0
      ) {
        throw new Error("The AI did not return any questions. Try again.");
      }

      setQuiz(generatedQuiz);
      setAnswers(Array(generatedQuiz.questions.length).fill(""));
      setCurrentIndex(0);
    } catch (err) {
      setError(err.message || "Unable to generate the quiz.");
    } finally {
      setLoading(false);
    }
  }

  function selectAnswer(answer) {
    setAnswers((previous) =>
      previous.map((value, index) =>
        index === currentIndex ? answer : value
      )
    );
  }

  async function handleSubmitQuiz() {
    if (!quiz || submitting) return;

    const unanswered = answers.filter((answer) => !answer).length;

    if (unanswered > 0) {
      const shouldSubmit = window.confirm(
        `You have ${unanswered} unanswered question(s). Submit anyway?`
      );

      if (!shouldSubmit) return;
    }

    setSubmitting(true);
    setError("");

    try {
      const evaluation = await learningApi.evaluateQuiz(quiz, answers);
      const results = evaluation.results || [];
      const totalQuestions = quiz.questions.length;

      const score = results.length
        ? results.filter((result) => result.is_correct).length
        : 0;

      const percentage = totalQuestions
        ? Number(((score / totalQuestions) * 100).toFixed(2))
        : 0;

      await learningRepository.saveQuizAttempt({
        learningSessionId: initial.learningSessionId || null,
        topic,
        concept: concept || null,
        questions: quiz.questions,
        answers: results.length ? results : answers,
        score,
        totalQuestions,
        percentage,
      });

      navigate(
        `/learning/${encodeURIComponent(topicId || topic)}/quiz/results`,
        {
          state: {
            topic,
            concept,
            concepts: initial.concepts || [],
            quiz,
            answers,
            evaluation,
          },
        }
      );
    } catch (err) {
      setError(err.message || "Unable to evaluate your answers.");
    } finally {
      setSubmitting(false);
    }
  }

  const questions = quiz?.questions || [];
  const question = questions[currentIndex];
  const progress = questions.length
    ? ((currentIndex + 1) / questions.length) * 100
    : 0;

  const answeredCount = answers.filter(Boolean).length;

  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl space-y-8 px-1 pb-14 sm:px-3">
      {/* Back navigation */}
      <button
        type="button"
        onClick={() =>
          navigate("/learning", {
            state: {
              topic,
              concepts: initial.concepts || [],
            },
          })
        }
        className="inline-flex items-center gap-2 text-sm text-[#66685F] transition-colors hover:text-[#292B26]"
      >
        <ArrowLeft size={16} />
        Back to Learning Hub
      </button>

      {/* Page heading */}
      <header className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#78602F]" />
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#78602F]">
            Learning mode / Knowledge check
          </p>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-mono text-3xl font-medium tracking-tight text-[#292B26] sm:text-4xl">
              Test your understanding.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#66685F]">
              Put your learning into practice. Work through the questions at
              your own pace and review your results once you're finished.
            </p>
          </div>

          {quiz && (
            <div className="flex items-center gap-3 border border-[#53664C]/30 bg-[#E3E8DB] px-4 py-3">
              <div className="flex h-9 w-9 items-center justify-center bg-[#F5F2E9] text-[#78602F]">
                <CircleHelp size={19} />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                  Questions answered
                </p>
                <p className="font-mono text-sm text-[#292B26]">
                  {answeredCount} / {questions.length}
                </p>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Quiz generation form */}
      {!quiz && (
        <form
          onSubmit={handleGenerateQuiz}
          className="overflow-hidden border border-[#D6D0C4] bg-[#FBF9F4]"
        >
          <div className="flex items-start gap-4 border-b border-[#D6D0C4] bg-[#DCCB9E]/40 p-5 sm:p-7">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#78602F]/30 bg-[#DCCB9E]/50 text-[#78602F]">
              <CircleHelp size={22} />
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#78602F]">
                Quiz configuration
              </p>
              <h2 className="mt-1 font-mono text-xl text-[#292B26]">
                Build your quiz
              </h2>
              <p className="mt-1 text-sm text-[#66685F]">
                Choose a topic and customise what you want to practise.
              </p>
            </div>
          </div>

          <div className="space-y-6 p-5 sm:p-7">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="quiz-topic"
                  className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-[#66685F]"
                >
                  Learning topic
                </label>
                <input
                  id="quiz-topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  required
                  placeholder="e.g. Machine Learning"
                  className="w-full border border-[#D6D0C4] bg-[#F5F2E9] px-4 py-3 text-base text-[#292B26] !outline-none focus-visible:!outline-none transition-colors placeholder:text-[#66685F] focus:border-[#53664C] focus:ring-2 focus:ring-[#53664C]/20 focus:bg-[#FBF9F4]"
                />
              </div>

              <div>
                <label
                  htmlFor="quiz-concept"
                  className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-[#66685F]"
                >
                  Specific concept
                  <span className="ml-2 normal-case tracking-normal text-[#66685F]">
                    (optional)
                  </span>
                </label>
                <input
                  id="quiz-concept"
                  value={concept}
                  onChange={(event) => setConcept(event.target.value)}
                  placeholder="e.g. Decision Trees"
                  className="w-full border border-[#D6D0C4] bg-[#F5F2E9] px-4 py-3 text-base text-[#292B26] !outline-none focus-visible:!outline-none transition-colors placeholder:text-[#66685F] focus:border-[#53664C] focus:ring-2 focus:ring-[#53664C]/20 focus:bg-[#FBF9F4]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="quiz-source"
                  className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-[#66685F]"
                >
                  Question source
                </label>
                <select
                  id="quiz-source"
                  value={sourceType}
                  onChange={(event) => setSourceType(event.target.value)}
                  className="w-full border border-[#D6D0C4] bg-[#F5F2E9] px-4 py-3 text-base text-[#292B26] !outline-none focus-visible:!outline-none focus:border-[#53664C] focus:ring-2 focus:ring-[#53664C]/20"
                >
                  <option value="generic">Topic and concept</option>
                  <option value="transcript" disabled={!initial.context}>
                    Selected video transcript
                  </option>
                </select>
                <p className="mt-2 text-xs leading-5 text-[#66685F]">
                  {initial.context
                    ? "You can generate questions from your selected video's transcript."
                    : "Transcript-based questions are available when starting a quiz from a video lesson."}
                </p>
              </div>

              <div>
                <label
                  htmlFor="quiz-count"
                  className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-[#66685F]"
                >
                  Number of questions
                </label>
                <select
                  id="quiz-count"
                  value={numberOfQuestions}
                  onChange={(event) =>
                    setNumberOfQuestions(Number(event.target.value))
                  }
                  className="w-full border border-[#D6D0C4] bg-[#F5F2E9] px-4 py-3 text-base text-[#292B26] !outline-none focus-visible:!outline-none focus:border-[#53664C] focus:ring-2 focus:ring-[#53664C]/20"
                >
                  {[5, 7, 10].map((count) => (
                    <option key={count} value={count}>
                      {count} questions
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs leading-5 text-[#66685F]">
                  Choose how many questions you'd like to attempt.
                </p>
              </div>
            </div>

            {error && (
              <div className="border border-[#A45D45]/30 bg-[#A45D45]/10 px-4 py-3 text-sm text-[#873F2D]">
                {error}
              </div>
            )}

            <div className="flex flex-col justify-between gap-4 border-t border-[#D6D0C4] pt-6 sm:flex-row sm:items-center">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                PrepareWise / Learning assessment
              </p>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 bg-[#78602F] px-6 py-3 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-[#604B24] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle className="animate-spin" size={17} />
                    Generating questions...
                  </>
                ) : (
                  <>
                    Generate quiz
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Active quiz */}
      {quiz && question && (
        <section className="overflow-hidden border border-[#D6D0C4] bg-[#FBF9F4]">
          {/* Quiz metadata */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D6D0C4] bg-[#DCCB9E]/40 px-5 py-4 sm:px-7">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                Current assessment
              </p>
              <p className="mt-1 text-sm font-medium text-[#292B26]">
                {quiz.topic || topic}
                {concept && (
                  <span className="font-normal text-[#66685F]">
                    {" "}
                    / {concept}
                  </span>
                )}
              </p>
            </div>

            <p className="font-mono text-xs tabular-nums text-[#66685F]">
              <span className="text-[#78602F]">
                {String(currentIndex + 1).padStart(2, "0")}
              </span>
              {" / "}
              {String(questions.length).padStart(2, "0")}
            </p>
          </div>

          {/* Progress */}
          <div className="h-2 w-full bg-[#E8E1D3]">
            <div
              className="h-full bg-[#A68B4F] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="p-5 sm:p-8">
            {/* Question */}
            <div className="mb-8">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-[#78602F]">
                Question {currentIndex + 1}
              </p>
              <h2 className="max-w-3xl text-xl font-medium leading-relaxed text-[#292B26] sm:text-2xl">
                {question.question}
              </h2>
            </div>

            {/* Answer options */}
            <div className="space-y-3">
              {question.options.map((option, index) => {
                const selected = answers[currentIndex] === option;

                return (
                  <button
                    type="button"
                    key={`${currentIndex}-${option}`}
                    onClick={() => selectAnswer(option)}
                    className={`flex w-full items-start gap-4 border p-4 text-left transition-all duration-200 focus-visible:ring-2 focus-visible:ring-[#53664C]/40 ${
                      selected
                        ? "border-[#53664C] bg-[#E3E8DB]"
                        : "border-[#D6D0C4] bg-[#FBF9F4] hover:border-[#53664C]/60 hover:bg-[#F5F2E9]"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center border font-mono text-xs transition-colors ${
                        selected
                          ? "border-[#53664C] bg-[#53664C] text-white"
                          : "border-[#D6D0C4] bg-[#F5F2E9] text-[#66685F]"
                      }`}
                    >
                      {selected ? (
                        <Check size={16} />
                      ) : (
                        String.fromCharCode(65 + index)
                      )}
                    </span>

                    <span className="pt-1 text-base leading-7 text-[#292B26]">
                      {option}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Navigation */}
            <div className="mt-9 flex flex-col-reverse justify-between gap-4 border-t border-[#D6D0C4] pt-6 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((index) => Math.max(0, index - 1))
                }
                disabled={currentIndex === 0 || submitting}
                className="inline-flex items-center justify-center gap-2 border border-[#D6D0C4] px-5 py-3 text-sm text-[#66685F] transition-colors hover:border-[#292B26] hover:text-[#292B26] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft size={16} />
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((index) =>
                      Math.min(questions.length - 1, index + 1)
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 bg-[#78602F] px-6 py-3 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-[#604B24]"
                >
                  Next question
                  <ArrowRight size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 bg-[#53664C] px-6 py-3 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-[#414F3B] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <LoaderCircle className="animate-spin" size={17} />
                  ) : (
                    <Send size={16} />
                  )}
                  {submitting ? "Evaluating..." : "Submit quiz"}
                </button>
              )}
            </div>

            {error && (
              <div className="mt-5 border border-[#A45D45]/30 bg-[#A45D45]/10 px-4 py-3 text-sm text-[#873F2D]">
                {error}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Small footer note */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D6D0C4] pt-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
          PrepareWise / Learn by doing
        </p>
        <p className="text-xs text-[#66685F]">
          {quiz
            ? "Your progress is kept as you move between questions."
            : "Generate a quiz whenever you're ready."}
        </p>
      </footer>
    </main>
  );
}
