
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";

export default function QuizResults() {
  const { state } = useLocation();
  const navigate = useNavigate();

  if (!state?.evaluation || !state?.quiz) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-5 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center border border-[#D6D0C4] bg-[#FBF9F4] text-[#78602F]">
          <XCircle size={25} />
        </div>

        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#78602F]">
          Learning mode / Results
        </p>

        <h1 className="mt-3 font-mono text-2xl text-[#292B26] sm:text-3xl">
          No quiz results found.
        </h1>

        <p className="mt-3 max-w-md text-sm leading-7 text-[#66685F]">
          Complete a quiz first to see your score and explanations.
        </p>

        <Link
          to="/learning"
          className="mt-7 inline-flex items-center gap-2 bg-[#78602F] px-5 py-3 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-[#695326]"
        >
          <ArrowLeft size={16} />
          Back to Learning Hub
        </Link>
      </main>
    );
  }

  const {
    evaluation,
    quiz,
    topic,
    concept,
    concepts = [],
  } = state;

  const percentage = Number(evaluation.percentage) || 0;
  const score = Number(evaluation.score) || 0;
  const total = Number(evaluation.total_questions) || quiz.questions.length;
  const reviewedResults = evaluation.results || [];

  const feedback =
    percentage >= 80
      ? {
          title: "Excellent understanding.",
          description:
            "You're building a strong grasp of this material. Keep challenging yourself with new concepts.",
          accent: "#53664C",
        }
      : percentage >= 50
        ? {
            title: "Good progress.",
            description:
              "You're getting there. Review the explanations below to strengthen your understanding.",
            accent: "#78602F",
          }
        : {
            title: "Keep building your foundation.",
            description:
              "Every attempt is a learning opportunity. Revisit the topic and try again when you're ready.",
            accent: "#A45D45",
          };

  const safePercentage = Math.min(100, Math.max(0, percentage));

  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl space-y-9 pb-14">
      {/* Back navigation */}
      <Link
        to="/learning"
        state={{ topic, concepts }}
        className="inline-flex items-center gap-2 text-sm text-[#66685F] transition-colors hover:text-[#292B26]"
      >
        <ArrowLeft size={16} />
        Learning Hub
      </Link>

      {/* Page heading */}
      <header className="space-y-4 border-b border-[#D6D0C4] pb-6">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#78602F]" />
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#78602F]">
            Learning mode / Results
          </p>
        </div>

        <div>
          <h1 className="font-mono text-3xl font-medium tracking-tight text-[#292B26] sm:text-4xl">
            Your learning review.
          </h1>

          <p className="mt-3 text-sm text-[#66685F]">
            {topic || quiz.topic}
            {concept ? ` / ${concept}` : ""}
          </p>
        </div>
      </header>

      {/* Score and next step */}
      <section className="grid gap-5 lg:grid-cols-[0.9fr_1.3fr]">
        {/* Score card */}
        <div className="flex flex-col items-center justify-center border border-[#D6D0C4] border-t-4 border-t-[#78602F] bg-[#F3EAD4] p-7 text-center sm:p-9">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#66685F]">
            Assessment score
          </p>

          <div className="relative my-7 flex h-44 w-44 items-center justify-center rounded-full">
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: `conic-gradient(${feedback.accent} ${safePercentage}%, #E8E1D3 ${safePercentage}% 100%)`,
              }}
            />

            <div className="absolute inset-[9px] flex flex-col items-center justify-center rounded-full bg-[#F3EAD4]">
              <span className="font-mono text-5xl font-medium tabular-nums text-[#292B26]">
                {Math.round(percentage)}%
              </span>
              <span className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                {score} of {total} correct
              </span>
            </div>
          </div>

          <h2 className="font-mono text-xl text-[#292B26]">
            {feedback.title}
          </h2>

          <p className="mt-3 max-w-xs text-sm leading-6 text-[#66685F]">
            {feedback.description}
          </p>

          <div className="mt-7 grid w-full grid-cols-2 border-t border-[#D6D0C4] pt-5">
            <div className="border-r border-[#D6D0C4]">
              <p className="font-mono text-2xl text-[#53664C]">
                {score}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                Correct
              </p>
            </div>

            <div>
              <p className="font-mono text-2xl text-[#A45D45]">
                {Math.max(0, total - score)}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                Incorrect
              </p>
            </div>
          </div>
        </div>

        {/* Next step card */}
        <div className="flex flex-col justify-between border border-[#D6D0C4] border-t-4 border-t-[#53664C] bg-[#E8E1D3] p-6 sm:p-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#78602F]">
              What comes next
            </p>

            <h2 className="mt-3 font-mono text-2xl text-[#292B26]">
              Make this attempt count.
            </h2>

            <p className="mt-4 max-w-lg text-sm leading-7 text-[#66685F]">
              Learning improves when you review mistakes and revisit concepts
              you found difficult. Use the explanations below to identify what
              you should study next.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/learning/${encodeURIComponent(topic || quiz.topic)}/quiz`,
                  {
                    state: {
                      topic: topic || quiz.topic,
                      concept,
                      concepts,
                    },
                  }
                )
              }
              className="inline-flex items-center justify-center gap-2 bg-[#78602F] px-5 py-3 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:bg-[#695326]"
            >
              <RotateCcw size={15} />
              Try another quiz
            </button>

            <Link
              to="/learning"
              state={{ topic, concepts }}
              className="inline-flex items-center justify-center gap-2 border border-[#D6D0C4] bg-[#FBF9F4] px-5 py-3 text-sm text-[#53664C] transition-colors hover:border-[#53664C] hover:bg-[#E3E8DB]"
            >
              Continue learning
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Answer review */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-3 border-b border-[#D6D0C4] pb-5 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#78602F]">
              Detailed assessment
            </p>

            <h2 className="mt-2 font-mono text-2xl text-[#292B26] sm:text-3xl">
              Learn from every answer.
            </h2>

            <p className="mt-2 text-sm text-[#66685F]">
              Review your choices and understand the correct answers.
            </p>
          </div>

          <span className="font-mono text-xs text-[#66685F]">
            {reviewedResults.length} / {total} reviewed
          </span>
        </div>

        <div className="space-y-4">
          {reviewedResults.map((result, index) => (
            <article
              key={`${result.question_index}-${index}`}
              className="border border-[#D6D0C4] bg-[#FBF9F4] transition-colors hover:border-[#B9B7AA]"
            >
              <div className="flex items-start gap-3 p-4 sm:gap-4 sm:p-6">
                {/* Answer status */}
                <div
                  className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center ${
                    result.is_correct
                      ? "bg-[#53664C] text-white"
                      : "bg-[#A45D45] text-white"
                  }`}
                >
                  {result.is_correct ? (
                    <CheckCircle2 size={20} />
                  ) : (
                    <XCircle size={20} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#526B80]">
                      Question {String(index + 1).padStart(2, "0")}
                    </p>

                    <span
                      className={`font-mono text-[11px] uppercase tracking-wider ${
                        result.is_correct
                          ? "bg-[#E3E8DB] px-2 py-1 font-semibold text-[#53664C]"
                          : "bg-[#F1DFD7] px-2 py-1 font-semibold text-[#873F2D]"
                      }`}
                    >
                      {result.is_correct ? "Correct" : "Incorrect"}
                    </span>
                  </div>

                  <h3 className="mt-3 break-words text-base font-semibold leading-7 text-[#292B26]">
                    {result.question}
                  </h3>

                  {/* Answer comparison */}
                  <div className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2">
                    <div className="border border-[#D6D0C4] bg-[#F5F2E9] p-4">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                        Your answer
                      </p>
                      <p
                        className={`mt-2 break-words text-sm leading-6 ${
                          result.is_correct
                            ? "text-[#53664C]"
                            : "text-[#A45D45]"
                        }`}
                      >
                        {result.selected_answer || "Not answered"}
                      </p>
                    </div>

                    <div className="border border-[#53664C]/20 bg-[#E3E8DB] p-4">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#53664C]">
                        Correct answer
                      </p>
                      <p className="mt-2 break-words text-sm font-medium leading-6 text-[#292B26]">
                        {result.correct_answer}
                      </p>
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="mt-4 border-l-4 border-[#78602F] bg-[#F3EAD4] p-4 sm:p-5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#78602F]">
                      Explanation
                    </p>

                    <p className="mt-2 break-words text-sm leading-7 text-[#292B26]">
                      {result.explanation}
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D6D0C4] pt-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
          PrepareWise / Learning assessment
        </p>

        <Link
          to="/learning"
          state={{ topic, concepts }}
          className="inline-flex items-center gap-2 text-xs text-[#66685F] transition-colors hover:text-[#292B26]"
        >
          Return to learning
          <ArrowRight size={14} />
        </Link>
      </footer>
    </main>
  );
}
