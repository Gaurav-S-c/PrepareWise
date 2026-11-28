
import { useEffect, useState } from "react";
import { learningRepository } from "../../services/learningRepository";
import {
  BookOpen,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  Clock3,
  TrendingUp,
  Trash2,
} from "lucide-react";

function getDateKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatDate(dateString) {
  if (!dateString) return "Date unavailable";

  return new Date(dateString).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function LearningProgress() {
  const [sessions, setSessions] = useState([]);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activityFilter, setActivityFilter] = useState("all");

  const [deletingId, setDeletingId] = useState(null);
const [deletingAll, setDeletingAll] = useState(false);
const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProgress() {
      setLoading(true);
      setError("");

      try {
        const [sessionData, quizData] = await Promise.all([
          learningRepository.getRecentSessions(50),
          learningRepository.getRecentQuizAttempts(50),
        ]);

        if (!cancelled) {
          setSessions(sessionData ?? []);
          setQuizAttempts(quizData ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Could not load your learning progress.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProgress();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDeleteActivity(activity) {
  const confirmed = window.confirm(
    `Are you sure you want to delete this ${
      activity.type === "session" ? "learning session" : "quiz attempt"
    }?`
  );

  if (!confirmed) return;

  setDeletingId(activity.id);
  setDeleteError("");

  try {
    if (activity.type === "session") {
      await learningRepository.deleteSession(activity.recordId);

      setSessions((current) =>
        current.filter((session) => session.id !== activity.recordId)
      );
    } else {
      await learningRepository.deleteQuizAttempt(activity.recordId);

      setQuizAttempts((current) =>
        current.filter((attempt) => attempt.id !== activity.recordId)
      );
    }
  } catch (err) {
    setDeleteError(err.message || "Could not delete this activity.");
  } finally {
    setDeletingId(null);
  }
}

async function handleDeleteAllProgress() {
  const confirmed = window.confirm(
    "Are you sure you want to delete ALL your learning sessions and quiz attempts? This action cannot be undone."
  );

  if (!confirmed) return;

  setDeletingAll(true);
  setDeleteError("");

  try {
    await learningRepository.deleteAllProgress();

    setSessions([]);
    setQuizAttempts([]);
  } catch (err) {
    setDeleteError(err.message || "Could not delete your learning progress.");
  } finally {
    setDeletingAll(false);
  }
}

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10">
        <p className="text-sm text-[#66685F]">
          Loading your learning progress...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10">
        <p role="alert" className="text-sm text-[#873F2D]">
          {error}
        </p>
      </main>
    );
  }

  const uniqueTopics = new Set(
    sessions
      .map((session) => session.topic?.trim().toLowerCase())
      .filter(Boolean)
  ).size;

  const totalQuizzes = quizAttempts.length;

  const averageScore = totalQuizzes
    ? Math.round(
        quizAttempts.reduce(
          (total, attempt) =>
            total + Number(attempt.percentage || 0),
          0
        ) / totalQuizzes
      )
    : 0;

  // Build the last seven days of activity.
  const today = new Date();

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(today.getDate() - (6 - index));

    const key = getDateKey(date);

    const sessionCount = sessions.filter((session) => {
      if (!session.started_at) return false;
      return getDateKey(new Date(session.started_at)) === key;
    }).length;

    const quizCount = quizAttempts.filter((attempt) => {
      if (!attempt.completed_at) return false;
      return getDateKey(new Date(attempt.completed_at)) === key;
    }).length;

    return {
      key,
      label: date.toLocaleDateString("en-IN", {
        weekday: "short",
      }),
      sessionCount,
      quizCount,
      total: sessionCount + quizCount,
    };
  });

  const maxActivity = Math.max(
    1,
    ...weeklyActivity.map((day) => day.total)
  );

  // Combine sessions and quizzes into one recent activity list.
  const recentActivity = [
    ...sessions.map((session) => ({
      id: `session-${session.id}`,
      recordId: session.id,
      type: "session",
      title: session.topic || "Learning session",
      description:
        session.concept ||
        session.video_title ||
        "Learning session started",
      date: session.started_at,
      status: session.status,
    })),

    ...quizAttempts.map((attempt) => ({
      id: `quiz-${attempt.id}`,
      recordId: attempt.id,
      type: "quiz",
      title: attempt.topic || "Quiz",
      description: `Quiz score: ${attempt.score}/${attempt.total_questions}`,
      date: attempt.completed_at,
      percentage: Number(attempt.percentage || 0),
    })),
  ]
    .filter((item) => item.date && !Number.isNaN(new Date(item.date).getTime()))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

    const filteredActivity = recentActivity.filter((activity) => {
    if (activityFilter === "concepts") {
        return activity.type === "session";
    }

    if (activityFilter === "quizzes") {
        return activity.type === "quiz";
    }

    return true;
    });

    // Prepare quiz attempts for the score trend chart.
    const scoreTrend = [...quizAttempts]
    .filter(
        (attempt) =>
        Number.isFinite(Number(attempt.percentage)) &&
        attempt.completed_at
    )
    .sort(
        (a, b) =>
        new Date(a.completed_at) - new Date(b.completed_at)
    )
    .slice(-8);

    const chartPoints = scoreTrend.map((attempt, index) => ({
    ...attempt,
    x:
        scoreTrend.length === 1
        ? 300
        : 32 + (index / (scoreTrend.length - 1)) * 536,
    y: 150 - (Number(attempt.percentage) / 100) * 120,
    }));

    const chartLinePoints = chartPoints
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

    // Calculate average quiz performance for each topic.
    const topicPerformance = Object.values(
    quizAttempts.reduce((groups, attempt) => {
        const topic = attempt.topic?.trim() || "Other";
        const key = topic.toLowerCase();
        const percentage = Number(attempt.percentage);

        if (!Number.isFinite(percentage)) return groups;

        if (!groups[key]) {
        groups[key] = {
            topic,
            totalScore: 0,
            attempts: 0,
        };
        }

        groups[key].totalScore += percentage;
        groups[key].attempts += 1;

        return groups;
    }, {})
    )
    .map((item) => ({
        ...item,
        average: Math.round(item.totalScore / item.attempts),
    }))
    .sort((a, b) => b.average - a.average);

    // Find the best and lowest individual quiz attempts.
    const validAttempts = quizAttempts.filter((attempt) =>
    Number.isFinite(Number(attempt.percentage))
    );

    const bestAttempt = validAttempts.length
    ? validAttempts.reduce((best, current) =>
        Number(current.percentage) > Number(best.percentage)
            ? current
            : best
        )
    : null;

    const lowestAttempt = validAttempts.length
    ? validAttempts.reduce((lowest, current) =>
        Number(current.percentage) < Number(lowest.percentage)
            ? current
            : lowest
        )
    : null;
  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl space-y-9 pb-14">
      {/* Page heading */}
      <header className="space-y-4 border-b border-[#D6D0C4] pb-7">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#526B80]" />
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] font-semibold text-[#526B80]">
            Your learning journey / Analytics
          </p>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-mono text-3xl font-medium tracking-tight text-[#292B26] sm:text-4xl">
              Learning Progress.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-[#66685F]">
              A record of what you've studied, how consistently you've
              practised, and where you're improving.
            </p>
          </div>

          <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
            Recent 50 records / Personal overview
          </p>
        </div>
      </header>

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 [&>*:nth-child(1)]:bg-[#E3E8DB] [&>*:nth-child(2)]:bg-[#EAE4EE] [&>*:nth-child(3)]:bg-[#F0E7CF] [&>*:nth-child(4)]:bg-[#E0E7EB]">
        <StatCard
          icon={BookOpen}
          label="Learning Sessions"
          value={sessions.length}
          accent="#53664C"
          detail="Sessions recorded"
        />

        <StatCard
          icon={BrainCircuit}
          label="Topics Explored"
          value={uniqueTopics}
          accent="#62546F"
          detail="Unique learning topics"
        />

        <StatCard
          icon={CheckCircle2}
          label="Quizzes Completed"
          value={totalQuizzes}
          accent="#78602F"
          detail="Assessment attempts"
        />

        <StatCard
          icon={TrendingUp}
          label="Average Quiz Score"
          value={`${averageScore}%`}
          accent="#526B80"
          detail="Across recent attempts"
        />
      </section>

      {/* Weekly activity */}
      <section className="border border-[#D6D0C4] bg-[#FBF9F4]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#D6D0C4] bg-[#E8E1D3] p-5 sm:flex-row sm:items-center sm:p-7">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#526B80]">
              Consistency / Last seven days
            </p>
            <h2 className="mt-2 font-mono text-xl text-[#292B26] sm:text-2xl">
              Learning activity
            </h2>
            <p className="mt-1 text-sm text-[#66685F]">
              Your daily learning sessions and completed quizzes.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <span className="flex items-center gap-2 text-xs text-[#66685F]">
              <span className="size-2.5 bg-[#526B80]" />
              Sessions
            </span>
            <span className="flex items-center gap-2 text-xs text-[#66685F]">
              <span className="size-2.5 bg-[#DCCB9E]" />
              Quizzes
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          <div className="flex h-48 items-end justify-between gap-2 sm:gap-5">
            {weeklyActivity.map((day) => (
              <div
                key={day.key}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-3"
              >
                <span className="font-mono text-xs tabular-nums text-[#66685F]">
                  {day.total > 0 ? day.total : ""}
                </span>

                <div className="flex h-36 w-full max-w-14 items-end overflow-hidden bg-[#E8E1D3] ring-1 ring-inset ring-[#D6D0C4]">
                  <div
                    className="flex w-full flex-col justify-end overflow-hidden transition-all duration-300"
                    style={{
                      height: `${(day.total / maxActivity) * 100}%`,
                    }}
                  >
                    {day.quizCount > 0 && (
                      <div
                        className="w-full bg-[#DCCB9E]"
                        style={{
                          height: `${(day.quizCount / day.total) * 100}%`,
                        }}
                      />
                    )}

                    {day.sessionCount > 0 && (
                      <div
                        className="w-full bg-[#526B80]"
                        style={{
                          height: `${(day.sessionCount / day.total) * 100}%`,
                        }}
                      />
                    )}
                  </div>
                </div>

                <span className="font-mono text-[11px] uppercase text-[#66685F]">
                  {day.label}
                </span>
              </div>
            ))}
          </div>

          {weeklyActivity.every((day) => day.total === 0) && (
            <p className="mt-5 border-t border-[#D6D0C4] pt-4 text-center text-sm text-[#66685F]">
              No learning activity recorded in the last seven days.
            </p>
          )}
        </div>
      </section>

      {/* Recent activity */}
      <section className="border border-[#D6D0C4] bg-[#FBF9F4]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#D6D0C4] p-5 sm:flex-row sm:items-center sm:p-7">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#53664C]">
              Your learning history
            </p>
            <h2 className="mt-2 font-mono text-xl text-[#292B26] sm:text-2xl">
              Recent activity
            </h2>
            <p className="mt-1 text-sm text-[#66685F]">
              Your latest learning sessions and quiz attempts.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDeleteAllProgress}
            disabled={
              deletingAll ||
              (sessions.length === 0 && quizAttempts.length === 0)
            }
            className="inline-flex items-center justify-center gap-2 border border-[#A45D45]/40 px-4 py-2.5 text-xs font-medium text-[#873F2D] transition-colors hover:bg-[#A45D45]/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={15} />
            {deletingAll ? "Deleting..." : "Delete all progress"}
          </button>
        </div>

        <div className="p-5 sm:p-7">
          {deleteError && (
            <p
              role="alert"
              className="mb-5 border border-[#A45D45]/30 bg-[#A45D45]/10 px-4 py-3 text-sm text-[#873F2D]"
            >
              {deleteError}
            </p>
          )}

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              {
                label: "All activity",
                value: "all",
                count: recentActivity.length,
              },
              {
                label: "Concepts",
                value: "concepts",
                count: recentActivity.filter(
                  (item) => item.type === "session"
                ).length,
              },
              {
                label: "Quizzes",
                value: "quizzes",
                count: recentActivity.filter(
                  (item) => item.type === "quiz"
                ).length,
              },
            ].map((filter) => {
              const active = activityFilter === filter.value;

              return (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setActivityFilter(filter.value)}
                  className={`inline-flex items-center gap-2 border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#526B80] ${
                    active
                      ? "border-[#526B80] bg-[#526B80] text-white"
                      : "border-[#D6D0C4] bg-[#FBF9F4] text-[#66685F] hover:border-[#53664C]"
                  }`}
                >
                  {filter.label}
                  <span className={active ? "text-white/90" : "text-[#66685F]"}>
                    {filter.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Activity list */}
          {filteredActivity.length === 0 ? (
            <div className="py-14 text-center">
              <BookOpen
                size={30}
                className="mx-auto text-[#66685F]"
              />

              <p className="mt-4 font-mono text-sm text-[#292B26]">
                {activityFilter === "concepts"
                  ? "No learning concepts recorded yet."
                  : activityFilter === "quizzes"
                    ? "No quizzes completed yet."
                    : "No learning activity yet."}
              </p>

              <p className="mt-2 text-xs text-[#66685F]">
                Your activity will appear here as you learn.
              </p>
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#D6D0C4]">
              {filteredActivity.map((activity) => {
                const isSession = activity.type === "session";
                const isDeleting = deletingId === activity.id;

                return (
                  <div
                    key={activity.id}
                    className="flex items-center gap-3 py-5 transition-colors hover:bg-[#F5F2E9] sm:gap-4"
                  >
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center ${
                        isSession
                          ? "bg-[#53664C]/10 text-[#53664C]"
                          : "bg-[#DCCB9E]/10 text-[#78602F]"
                      }`}
                    >
                      {isSession ? (
                        <BookOpen size={18} />
                      ) : (
                        <BrainCircuit size={18} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#292B26]">
                        {activity.title}
                      </p>

                      <p className="mt-1 truncate text-xs text-[#66685F]">
                        {activity.description}
                      </p>

                      <p className="mt-1 font-mono text-[11px] text-[#66685F]">
                        {formatDate(activity.date)}
                      </p>
                    </div>

                    {isSession ? (
                      <span
                        className={`hidden shrink-0 border px-2.5 py-1 font-mono text-[11px] uppercase sm:inline-block ${
                          activity.status === "completed"
                            ? "border-[#53664C]/30 bg-[#53664C]/10 text-[#53664C]"
                            : "border-[#78602F]/30 bg-[#DCCB9E]/10 text-[#78602F]"
                        }`}
                      >
                        {activity.status === "completed"
                          ? "Completed"
                          : "In progress"}
                      </span>
                    ) : (
                      <span className="shrink-0 font-mono text-sm tabular-nums text-[#78602F]">
                        {activity.percentage}%
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteActivity(activity)}
                      disabled={deletingAll || isDeleting}
                      aria-label={`Delete ${activity.title}`}
                      title="Delete activity"
                      className="shrink-0 p-2 text-[#873F2D] transition-colors hover:bg-[#A45D45]/10 hover:text-[#A45D45] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-5 border-t border-[#D6D0C4] pt-4 font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
            Showing your 8 most recent activities
          </p>
        </div>
      </section>

      {/* Quiz performance */}
      <section className="space-y-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#78602F]">
            Performance insights
          </p>
          <h2 className="mt-2 font-mono text-2xl text-[#292B26] sm:text-3xl">
            Quiz performance.
          </h2>
          <p className="mt-2 text-sm text-[#66685F]">
            Understand your strengths and track your improvement.
          </p>
        </div>

        {validAttempts.length === 0 ? (
          <div className="border border-[#D6D0C4] bg-[#FBF9F4] px-5 py-12 text-center">
            <BrainCircuit
              size={30}
              className="mx-auto text-[#78602F]"
            />
            <h3 className="mt-4 font-mono text-sm text-[#292B26]">
              No quiz performance data yet
            </h3>
            <p className="mt-2 text-sm text-[#66685F]">
              Complete a quiz to see your performance analytics.
            </p>
          </div>
        ) : (
          <>
            {/* Performance highlights */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div className="min-w-0 border border-[#D6D0C4] bg-[#E0E7EB] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#66685F]">Overall average</p>
                  <TrendingUp size={18} className="text-[#526B80]" />
                </div>
                <p className="mt-4 font-mono text-3xl text-[#292B26]">
                  {averageScore}%
                </p>
                <p className="mt-2 text-xs text-[#66685F]">
                  Across {totalQuizzes} quiz attempts
                </p>
              </div>

              <div className="min-w-0 border border-[#D6D0C4] bg-[#E3E8DB] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#66685F]">Best score</p>
                  <CheckCircle2 size={18} className="text-[#53664C]" />
                </div>
                <p className="mt-4 font-mono text-3xl text-[#53664C]">
                  {bestAttempt ? `${Number(bestAttempt.percentage)}%` : "—"}
                </p>
                <p className="mt-2 truncate text-xs text-[#66685F]">
                  {bestAttempt?.topic || "No topic available"}
                </p>
              </div>

              <div className="min-w-0 border border-[#D6D0C4] bg-[#F1DFD7] p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#66685F]">Lowest score</p>
                  <TrendingUp
                    size={18}
                    className="rotate-180 text-[#A45D45]"
                  />
                </div>
                <p className="mt-4 font-mono text-3xl text-[#A45D45]">
                  {lowestAttempt
                    ? `${Number(lowestAttempt.percentage)}%`
                    : "—"}
                </p>
                <p className="mt-2 truncate text-xs text-[#66685F]">
                  {lowestAttempt?.topic || "No topic available"}
                </p>
              </div>
            </div>

            {/* Score trend */}
            <div className="border border-[#D6D0C4] bg-[#FBF9F4] p-5 sm:p-7">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#526B80]">
                  Performance over time
                </p>
                <h3 className="mt-2 font-mono text-xl text-[#292B26]">
                  Score trend
                </h3>
                <p className="mt-1 text-sm text-[#66685F]">
                  Your latest {scoreTrend.length} quiz attempts, in chronological order.
                </p>
              </div>

              {scoreTrend.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#66685F]">
                  No valid quiz scores available.
                </p>
              ) : (
                <>
                  <div className="mt-7 w-full overflow-hidden">
                    <svg
                      viewBox="0 0 600 180"
                      className="h-auto w-full"
                      role="img"
                      aria-label="Quiz score trend chart"
                    >
                      {[0, 25, 50, 75, 100].map((value) => {
                        const y = 150 - (value / 100) * 120;

                        return (
                          <g key={value}>
                            <line
                              x1="32"
                              y1={y}
                              x2="568"
                              y2={y}
                              stroke="#D6D0C4"
                              strokeDasharray="4 4"
                            />
                            <text
                              x="24"
                              y={y + 4}
                              fontSize="10"
                              fill="#66685F"
                              textAnchor="end"
                            >
                              {value}
                            </text>
                          </g>
                        );
                      })}

                      {chartPoints.length > 1 && (
                        <polyline
                          points={chartLinePoints}
                          fill="none"
                          stroke="#526B80"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {chartPoints.map((point) => (
                        <g key={point.id}>
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r="5"
                            fill="#526B80"
                            stroke="white"
                            strokeWidth="2"
                          />
                          <text
                            x={point.x}
                            y={Math.max(12, point.y - 12)}
                            fontSize="11"
                            fill="#292B26"
                            textAnchor="middle"
                            fontWeight="600"
                          >
                            {Math.round(Number(point.percentage))}%
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>

                  <div className="mt-2 flex justify-between gap-2">
                    {chartPoints.map((point) => (
                      <span
                        key={point.id}
                        className="min-w-0 flex-1 truncate text-center font-mono text-[10px] text-[#66685F]"
                      >
                        {formatDate(point.completed_at)}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Topic-wise performance */}
            <div className="border border-[#D6D0C4] bg-[#FBF9F4] p-5 sm:p-7">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#62546F]">
                  Knowledge overview
                </p>
                <h3 className="mt-2 font-mono text-xl text-[#292B26]">
                  Topic-wise performance
                </h3>
                <p className="mt-1 text-sm text-[#66685F]">
                  Your average quiz score across different subjects.
                </p>
              </div>

              {topicPerformance.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#66685F]">
                  No topic performance data available.
                </p>
              ) : (
                <div className="mt-7 space-y-6">
                  {topicPerformance.map((item) => (
                    <div key={item.topic.toLowerCase()}>
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#292B26]">
                            {item.topic}
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-[#66685F]">
                            {item.attempts}{" "}
                            {item.attempts === 1 ? "attempt" : "attempts"}
                          </p>
                        </div>

                        <span className="shrink-0 font-mono text-sm text-[#62546F]">
                          {item.average}%
                        </span>
                      </div>

                      <div className="h-2.5 overflow-hidden bg-[#DDD5E5]">
                        <div
                          className="h-full bg-[#62546F] transition-all duration-500"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, item.average)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D6D0C4] pt-5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
          PrepareWise / Learning analytics
        </p>
        <p className="text-xs text-[#66685F]">
          Your progress is based on your recent 50 records.
        </p>
      </footer>
    </main>
  );
}


function StatCard({ icon: Icon, label, value, accent, detail }) {
  return (
    <div className="border border-[#D6D0C4] bg-[#FBF9F4] p-5 transition-colors hover:border-[#526B80]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
            {label}
          </p>
          <p className="mt-4 font-mono text-4xl font-medium tabular-nums text-[#292B26]">
            {value}
          </p>
        </div>

        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center"
          style={{ backgroundColor: `${accent}18`, color: accent }}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-xs text-[#66685F]">{detail}</p>

      <div
        className="mt-5 h-[2px] w-full"
        style={{ backgroundColor: accent }}
      />
    </div>
  );
}