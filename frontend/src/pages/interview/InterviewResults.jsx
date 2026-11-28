
import { useEffect, useState } from "react";
import { useParams, Link ,useLocation } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ChevronDown,
  ChevronUp,
  Target,
  MessageSquare,
  TrendingUp,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { interviewService } from "../../services/interviewService";

function formatScore(score) {
  return typeof score === "number" ? `${Math.round(score)}/100` : "N/A";
}


function QuestionResult({ question, index, job }) {
  const [expanded, setExpanded] = useState(index === 0);
  const answer = question.answer;

  return (
    <article className="min-w-0 overflow-hidden border border-line bg-[#FBF9F4]">
      <button
        type="button"
        onClick={() => setExpanded((previous) => !previous)}
        className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-[#E8E1D3]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#526B80] sm:flex-nowrap sm:gap-4 sm:p-6"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#AABAC7] bg-[#E0E7EB] font-mono text-sm font-semibold text-[#526B80]">
            {String(index + 1).padStart(2, "0")}
          </span>

          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                {question.category || "Interview question"}
              </span>

              {question.is_follow_up && (
                <span className="border border-amber/30 bg-[#DCCB9E]/50 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#78602F]">
                  Follow-up
                </span>
              )}
            </div>

            <h3 className="text-sm font-medium leading-6 text-ink sm:text-base">
              {question.question}
            </h3>

            <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
              {answer ? "Evaluation available" : "Awaiting evaluation"}
            </p>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          <span className={`font-mono text-lg ${
            answer ? "text-[#53664C]" : "text-[#66685F]"
          }`}>
            {answer ? formatScore(answer.overall_score) : "—"}
          </span>

          {expanded ? (
            <ChevronUp size={17} className="text-[#66685F]" />
          ) : (
            <ChevronDown size={17} className="text-[#66685F]" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="space-y-7 border-t border-line p-4 sm:p-6">
          {!answer ? (
            <div className="border border-amber/30 bg-[#DCCB9E]/30 p-5">
              {job?.status === "queued" || job?.status === "processing" ? (
                <div className="flex items-start gap-3">
                  <LoaderCircle
                    size={19}
                    className="mt-0.5 shrink-0 animate-spin text-[#78602F]"
                  />
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Evaluation in progress
                    </p>
                    <p className="mt-1 text-xs leading-6 text-[#66685F]">
                      Your answer is being reviewed. This section will update
                      automatically when the evaluation is ready.
                    </p>
                  </div>
                </div>
              ) : job?.status === "failed" ? (
                <div className="flex items-start gap-3">
                  <AlertCircle
                    size={19}
                    className="mt-0.5 shrink-0 text-[#A45D45]"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#A45D45]">
                      Evaluation failed
                    </p>
                    <p className="mt-1 text-xs leading-6 text-[#66685F]">
                      {job.error_message || "We couldn't evaluate this answer."}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#66685F]">
                  No saved evaluation was found for this question.
                </p>
              )}
            </div>
          ) : (
            <>
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <MessageSquare size={16} className="text-[#526B80]" />
                  <h4 className="font-mono text-xs uppercase tracking-wider text-ink">
                    Your answer
                  </h4>
                </div>

                <div className="border border-line bg-paper p-5">
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-7 text-ink/90">
                    {answer.transcript || "No transcript available."}
                  </p>
                </div>
              </section>

              {answer.feedback && (
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <Target size={16} className="text-[#62546F]" />
                    <h4 className="font-mono text-xs uppercase tracking-wider text-ink">
                      Overall feedback
                    </h4>
                  </div>

                  <p className="break-words border-l-2 border-[#B7A8C5] bg-[#DDD5E5]/45 px-4 py-4 text-[15px] leading-7 text-ink/90">
                    {answer.feedback}
                  </p>
                </section>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <section className="border border-sage/25 bg-[#53664C]/8 p-5">
                  <h4 className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#53664C]">
                    <CheckCircle2 size={16} />
                    Strengths
                  </h4>

                  {answer.strengths?.length ? (
                    <ul className="space-y-3">
                      {answer.strengths.map((item, i) => (
                        <li
                          key={i}
                          className="flex min-w-0 items-start gap-2 break-words text-sm leading-7 text-ink/90"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-sage" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-[#66685F]">
                      No strengths recorded.
                    </p>
                  )}
                </section>

                <section className="border border-amber/25 bg-[#DCCB9E]/30 p-5">
                  <h4 className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#78602F]">
                    <TrendingUp size={16} />
                    Areas to improve
                  </h4>

                  {answer.areas_for_improvement?.length ? (
                    <ul className="space-y-3">
                      {answer.areas_for_improvement.map((item, i) => (
                        <li
                          key={i}
                          className="flex min-w-0 items-start gap-2 break-words text-sm leading-7 text-ink/90"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-amber" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-[#66685F]">
                      No improvement areas recorded.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      )}
    </article>
  );
}


export default function InterviewResults() {
  const { sessionId } = useParams();
  const location = useLocation();
  const warning = location.state?.warning;

useEffect(() => {
  if (warning) {
    sessionStorage.removeItem(
      `preparewise_interview_warning_${sessionId}`
    );
  }
}, [warning, sessionId]);
  const { session: authSession } = useAuth();

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [processingStatus, setProcessingStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchResults() {
      try {
        setLoading(true);
        setError("");

        const token = authSession?.access_token;

        if (!token) {
          throw new Error("Your session has expired. Please log in again.");
        }

        const [resultsResponse, statusResponse] = await Promise.all([
          interviewService.getInterviewResults(sessionId, token),
          interviewService.getProcessingStatus(sessionId, token),
        ]);

        if (!cancelled) {
          setResults(resultsResponse.data);
          setProcessingStatus(statusResponse.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load interview results.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (sessionId && authSession?.access_token) {
      fetchResults();
    } else if (!authSession) {
      setLoading(true);
    }

    return () => {
      cancelled = true;
    };
  }, [sessionId, authSession]);

  // Refresh results while background evaluations are running.
    useEffect(() => {
      if (
        !sessionId ||
        !authSession?.access_token ||
        !processingStatus ||
        processingStatus.processingJobs === 0
      ) {
        return;
      }

      let cancelled = false;
      let timeoutId;

      const token = authSession.access_token;

      async function refreshResults() {
        try {
          const statusResponse =
            await interviewService.getProcessingStatus(sessionId, token);

          if (cancelled) return;

          setProcessingStatus(statusResponse.data);

          const resultsResponse =
            await interviewService.getInterviewResults(sessionId, token);

          if (cancelled) return;

          setResults(resultsResponse.data);

          // Continue polling only while jobs are pending.
          if (statusResponse.data.processingJobs > 0) {
            timeoutId = setTimeout(refreshResults, 2000);
          }
        } catch (err) {
          if (!cancelled) {
            console.error("Could not refresh interview results:", err);
            timeoutId = setTimeout(refreshResults, 4000);
          }
        }
      }

      timeoutId = setTimeout(refreshResults, 2000);

      return () => {
        cancelled = true;
        clearTimeout(timeoutId);
      };
    }, [sessionId, authSession, processingStatus]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <LoaderCircle size={34} className="animate-spin text-[#A45D45]" />
        <p className="mt-4 text-sm text-[#66685F]">
          Loading your interview results...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <AlertCircle size={36} className="mx-auto text-[#A45D45]" />
        <h2 className="mt-4 font-serif text-2xl">Unable to load results</h2>
        <p className="mt-3 text-sm text-[#66685F]">{error}</p>
        <Link
          to="/progress/interviews"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#A45D45]"
        >
          <ArrowLeft size={16} />
          Back to interview history
        </Link>
      </div>
    );
  }

  if (!results) return null;

  const { session, summary, questions } = results;

  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-8 pb-16 sm:space-y-10">
      {/* Header */}
      <header>
        <Link
          to="/progress/interviews"
          className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#66685F] transition hover:text-[#526B80]"
        >
          <ArrowLeft size={15} />
          Interview history
        </Link>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#526B80]">
              Interview report / {sessionId?.slice(0, 8)}
            </p>

            <h1 className="mt-3 text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Performance review<span className="text-[#526B80]">.</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#66685F]">
              Review your answers, understand your strengths, and identify
              where you can improve.
            </p>
          </div>

          <div className="border border-line bg-[#FBF9F4] px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#66685F]">
              Report status
            </p>
            <div className="mt-2 flex items-center gap-2">
              {processingStatus?.processingJobs > 0 ? (
                <>
                  <LoaderCircle size={14} className="animate-spin text-[#78602F]" />
                  <span className="font-mono text-xs text-[#78602F]">
                    Processing
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} className="text-[#53664C]" />
                  <span className="font-mono text-xs text-[#53664C]">
                    Evaluations ready
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Automatic termination warning */}
      {warning && (
        <div className="flex items-start gap-3 border border-amber/30 bg-[#DCCB9E]/30 p-5">
          <AlertCircle size={19} className="mt-0.5 shrink-0 text-[#78602F]" />

          <div>
            <h2 className="text-sm font-medium text-ink">
              Interview ended automatically
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#66685F]">{warning}</p>
            <p className="mt-2 text-xs leading-5 text-[#66685F]">
              Your previously submitted answers and their evaluations have
              been preserved.
            </p>
          </div>
        </div>
      )}

      {/* Summary */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#66685F]">
            Performance overview
          </p>
          <span className="font-mono text-[11px] text-[#66685F]">
            KEY METRICS
          </span>
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="min-w-0 border border-line border-t-2 border-t-[#62546F] bg-[#DDD5E5] p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[#66685F]">
              <Target size={16} className="text-[#62546F]" />
              <span className="font-mono text-[11px] uppercase tracking-wider">
                Average score
              </span>
            </div>

            <p className="mt-5 font-mono text-3xl tabular-nums sm:text-4xl text-[#62546F]">
              {summary.averageScore !== null
                ? summary.averageScore
                : "—"}
              {summary.averageScore !== null && (
                <span className="ml-1 text-base text-[#66685F]">/100</span>
              )}
            </p>
            <p className="mt-3 text-[13px] text-[#66685F]">
              Across evaluated answers
            </p>
          </div>

          <div className="min-w-0 border border-line border-t-2 border-t-[#53664C] bg-[#E3E8DB] p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[#66685F]">
              <CheckCircle2 size={16} className="text-[#53664C]" />
              <span className="font-mono text-[11px] uppercase tracking-wider">
                Questions answered
              </span>
            </div>

            <p className="mt-5 font-mono text-3xl tabular-nums sm:text-4xl text-[#53664C]">
              {summary.questionsAnswered}
              <span className="ml-1 text-base text-[#66685F]">
                / {summary.totalQuestions}
              </span>
            </p>
            <p className="mt-3 text-[13px] text-[#66685F]">
              Submitted responses
            </p>
          </div>

          <div className="min-w-0 border border-line border-t-2 border-t-[#526B80] bg-[#E0E7EB] p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[#66685F]">
              <MessageSquare size={16} className="text-[#526B80]" />
              <span className="font-mono text-[11px] uppercase tracking-wider">
                Follow-up questions
              </span>
            </div>

            <p className="mt-5 font-mono text-3xl tabular-nums sm:text-4xl text-[#526B80]">
              {summary.followUpQuestions}
            </p>
            <p className="mt-3 text-[13px] text-[#66685F]">
              Additional questions generated
            </p>
          </div>
        </div>
      </section>

      {/* Session information */}
      <section className="border border-line border-l-4 border-l-[#526B80] bg-[#E8E1D3] p-6 text-ink sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#66685F]">
              Interviewed for
            </p>

            <h2 className="mt-3 break-words text-2xl font-medium sm:text-3xl">
              {session.target_role || "Interview"}
            </h2>

            <p className="mt-3 font-mono text-[13px] text-[#66685F]">
              {new Date(session.created_at).toLocaleDateString(undefined, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>

          <div className="border border-[#D6D0C4] bg-[#F5F2E9]/70 px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#66685F]">
              Session ID
            </p>
            <p className="mt-2 font-mono text-xs text-ink/80">
              {session.id?.slice(0, 12)}
            </p>
          </div>
        </div>
      </section>

      {/* Individual evaluations */}
      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#62546F]">
              Detailed review
            </p>

            <h2 className="mt-2 text-2xl font-medium tracking-tight text-ink sm:text-3xl">
              Question by question<span className="text-[#62546F]">.</span>
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#66685F]">
              Select any question to review its transcript and AI evaluation.
            </p>
          </div>

          <span className="font-mono text-[13px] text-[#66685F]">
            {questions.length} QUESTIONS
          </span>
        </div>

        <div className="space-y-3">
          {questions.map((question, index) => (
            <QuestionResult
              key={question.id}
              question={question}
              index={index}
              job={processingStatus?.jobs?.find(
                (item) => item.question_id === question.id
              )}
            />
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
          PREPAREWISE / INTERVIEW REPORT
        </p>

        <Link
          to="/progress/interviews"
          className="inline-flex items-center gap-2 border border-line bg-[#FBF9F4] px-4 py-3 font-mono text-xs text-ink transition hover:border-[#526B80] hover:text-[#526B80]"
        >
          <ArrowLeft size={14} />
          Back to history
        </Link>
      </footer>
    </main>
  );

}
