
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock3,
  FileText,
  LoaderCircle,
  RefreshCw,
  Trophy,
  Video,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { interviewService } from "../../services/interviewService";

function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyles(status) {
  switch (status) {
    case "completed":
      return "border-sage/30 bg-sage/10 text-sage";
    case "in_progress":
      return "border-[#DCCB9E] bg-[#DCCB9E]/40 text-[#705725]";
    case "abandoned":
      return "border-[#A45D45]/30 bg-[#A45D45]/10 text-[#A45D45]";
    default:
      return "border-line bg-paper text-[#66685F]";
  }
}

function formatStatus(status) {
  const labels = {
    completed: "Completed",
    in_progress: "In progress",
    abandoned: "Abandoned",
    draft: "Draft",
  };

  return labels[status] || "Unknown";
}

function StatCard({ label, value, description, icon: Icon, accent }) {
  const accents = {
    sage: "text-sage",
    lavender: "text-[#62546F]",
    teal: "text-[#526B80]",
  };

  return (
    <div className={`min-w-0 border border-line border-t-2 p-5 sm:p-6 ${accent === "teal" ? "border-t-[#526B80] bg-[#526B80]/10" : accent === "sage" ? "border-t-[#53664C] bg-[#53664C]/10" : "border-t-[#62546F] bg-[#DDD5E5]/60"}`}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
          {label}
        </p>
        <Icon size={18} className={accents[accent]} />
      </div>

      <p className={`mt-4 font-mono text-4xl tabular-nums ${accents[accent]}`}>
        {value}
      </p>

      <p className="mt-2 text-sm leading-5 text-[#66685F]">{description}</p>
    </div>
  );
}

export default function InterviewHistory() {
  const { session, loading: authLoading } = useAuth();
  const token = session?.access_token;

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!token) {
      setError("Please sign in to view your interview history.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchHistory() {
      try {
        setLoading(true);
        setError("");

        const response = await interviewService.getSessions(token, 20);

        if (!cancelled) {
          setInterviews(response.data || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load interview history.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchHistory();

    return () => {
      cancelled = true;
    };
  }, [token, authLoading]);

  const stats = useMemo(() => {
    const completed = interviews.filter(
      (interview) => interview.displayStatus === "completed"
    ).length;

    const scoredInterviews = interviews.filter(
      (interview) =>
        interview.averageScore !== null &&
        interview.averageScore !== undefined
    );

    const averageScore = scoredInterviews.length
      ? Math.round(
          scoredInterviews.reduce(
            (total, interview) => total + Number(interview.averageScore),
            0
          ) / scoredInterviews.length
        )
      : null;

    return {
      total: interviews.length,
      completed,
      averageScore,
    };
  }, [interviews]);

  async function handleDeleteInterview(sessionId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this interview? Its questions, answers, and report will also be permanently deleted."
    );

    if (!confirmed) return;

    try {
      setDeletingId(sessionId);
      setActionError("");

      await interviewService.deleteInterview(sessionId, token);

      setInterviews((previous) =>
        previous.filter((interview) => interview.id !== sessionId)
      );

      setIsAllSelected(false);
    } catch (err) {
      setActionError(err.message || "Failed to delete interview.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDeleteAll() {
    if (!isAllSelected || interviews.length === 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete all ${interviews.length} interview sessions and their reports? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingAll(true);
      setActionError("");

      await interviewService.deleteAllInterviews(token);

      setInterviews([]);
      setIsAllSelected(false);
    } catch (err) {
      setActionError(err.message || "Failed to delete interview history.");
    } finally {
      setDeletingAll(false);
    }
  }

  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-8 pb-12 sm:space-y-10">
      {/* Header */}
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#526B80]">
          Your practice journal
        </p>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              Interview history<span className="text-[#526B80]">.</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#66685F]">
              Look back at your practice sessions, review your performance,
              and keep improving.
            </p>
          </div>

          <Link
            to="/interview"
            className="inline-flex items-center gap-2 bg-[#A45D45] px-5 py-3 font-mono text-sm text-white transition hover:bg-ink"
          >
            <Video size={15} />
            New interview
            <ArrowRight size={14} />
          </Link>
        </div>
      </header>

      {/* Loading */}
      {loading ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
          <LoaderCircle size={27} className="animate-spin text-[#526B80]" />
          <p className="mt-4 font-mono text-xs uppercase tracking-wider text-[#66685F]">
            Loading your interviews...
          </p>
        </div>
      ) : error ? (
        <div className="border border-[#A45D45]/30 bg-[#A45D45]/5 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle size={19} className="mt-0.5 text-[#A45D45]" />
            <div>
              <p className="text-sm text-[#A45D45]">{error}</p>

              <button
                onClick={() => window.location.reload()}
                className="mt-4 inline-flex items-center gap-2 font-mono text-xs text-[#A45D45] transition hover:underline"
              >
                <RefreshCw size={14} />
                Try again
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Statistics */}
          <section>
            <div className="mb-4 flex items-center justify-between">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#66685F]">
                Practice overview
              </p>
              <span className="font-mono text-[11px] text-[#66685F]">
                KEY METRICS
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              <StatCard
                label="Total interviews"
                value={stats.total}
                description="Practice sessions created"
                icon={Video}
                accent="teal"
              />

              <StatCard
                label="Completed"
                value={stats.completed}
                description="Sessions fully evaluated"
                icon={Trophy}
                accent="sage"
              />

              <StatCard
                label="Average score"
                value={
                  stats.averageScore !== null
                    ? `${stats.averageScore}/100`
                    : "—"
                }
                description="Across sessions with evaluated answers"
                icon={FileText}
                accent="lavender"
              />
            </div>
          </section>

          {/* Recent interviews */}
          <section>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#66685F]">
                  Practice archive
                </p>
                <h2 className="mt-2 text-2xl font-medium tracking-tight text-ink">
                  Recent interviews<span className="text-[#526B80]">.</span>
                </h2>
                <p className="mt-2 text-sm text-[#66685F]">
                  Your latest practice sessions
                </p>
              </div>

              {interviews.length > 0 && (
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex cursor-pointer items-center gap-2 font-mono text-xs text-[#66685F]">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={(e) => setIsAllSelected(e.target.checked)}
                      disabled={deletingAll || deletingId !== null}
                      className="h-4 w-4 accent-[#526B80]"
                    />
                    Select all
                  </label>

                  <button
                    onClick={handleDeleteAll}
                    disabled={
                      !isAllSelected || deletingAll || deletingId !== null
                    }
                    className="inline-flex items-center gap-2 border border-[#A45D45]/30 px-3 py-2 font-mono text-xs text-[#A45D45] transition hover:bg-[#A45D45]/5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {deletingAll ? (
                      <LoaderCircle size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    {deletingAll ? "Deleting..." : "Delete all"}
                  </button>
                </div>
              )}
            </div>

            {actionError && (
              <div className="mt-4 flex items-start gap-2 border border-[#A45D45]/30 bg-[#A45D45]/5 p-4 text-sm text-[#A45D45]">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {actionError}
              </div>
            )}

            {/* Empty state */}
            {interviews.length === 0 ? (
              <div className="mt-6 border border-dashed border-line bg-[#E8E1D3]/40 px-6 py-16 text-center">
                <Video size={27} className="mx-auto text-[#526B80]" />

                <h3 className="mt-5 text-xl font-medium text-ink">
                  Your journey starts here.
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-[#66685F]">
                  You haven't created an interview session yet. Start
                  practicing and your sessions will appear here.
                </p>

                <Link
                  to="/interview"
                  className="mt-6 inline-flex items-center gap-2 font-mono text-xs text-[#526B80] transition hover:underline"
                >
                  Start your first interview
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {interviews.map((interview, index) => {
                  const status =
                    interview.displayStatus || interview.status;

                  return (
                    <article
                      key={interview.id}
                      className="min-w-0 border border-line bg-[#FBF9F4] p-4 transition-colors hover:border-[#526B80]/60 sm:p-6"
                    >
                      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
                        <div className="flex min-w-0 items-start gap-4">
                          <span className="hidden h-10 w-10 shrink-0 items-center justify-center border border-line bg-[#E8E1D3] font-mono text-xs text-[#66685F] sm:flex">
                            {String(index + 1).padStart(2, "0")}
                          </span>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-3">
                              <h3 className="break-words text-lg font-medium text-ink">
                                {interview.target_role || "Interview practice"}
                              </h3>

                              <span
                                className={`border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider ${getStatusStyles(status)}`}
                              >
                                {formatStatus(status)}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#66685F]">
                              <span className="inline-flex items-center gap-1.5">
                                <Clock3 size={13} />
                                {formatDate(interview.created_at)}
                              </span>

                              <span>
                                {interview.questionsAnswered || 0} /{" "}
                                {interview.totalQuestions || 0} questions evaluated
                              </span>

                              <span>
                                {interview.followUpQuestions || 0} follow-up questions
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 xl:shrink-0 xl:justify-end xl:border-0 xl:pt-0">
                          <div className="min-w-[90px]">
                            <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                              Average score
                            </p>

                            <p className="mt-1 font-mono text-2xl tabular-nums text-[#526B80]">
                              {interview.averageScore !== null &&
                              interview.averageScore !== undefined
                                ? interview.averageScore
                                : "—"}
                              <span className="ml-1 text-xs text-[#66685F]">
                                / 100
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/interview/${interview.id}/results`}
                              className="inline-flex items-center gap-2 border border-[#526B80]/40 bg-[#526B80]/5 px-3 py-2.5 font-mono text-xs text-[#526B80] transition hover:border-[#526B80] hover:bg-[#526B80]/5"
                            >
                              View report
                              <ArrowRight size={14} />
                            </Link>

                            <button
                              onClick={() =>
                                handleDeleteInterview(interview.id)
                              }
                              disabled={deletingId !== null || deletingAll}
                              className="inline-flex items-center gap-2 border border-[#A45D45]/25 px-3 py-2.5 font-mono text-xs text-[#A45D45] transition hover:bg-[#A45D45]/5 disabled:cursor-not-allowed disabled:opacity-50"
                              title="Delete interview"
                            >
                              {deletingId === interview.id ? (
                                <LoaderCircle
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2 size={14} />
                              )}
                              <span className="hidden sm:inline">
                                {deletingId === interview.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
