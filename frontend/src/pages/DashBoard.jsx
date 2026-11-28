
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Video,
  Brain,
  Target,
  Activity,
  CalendarDays,
  LoaderCircle,
  Sparkles,
  GraduationCap,
  UserRound,
  Code2,
  BrainCircuit,
  Rocket,
  Cat,
  Coffee,
  CircleAlert,
  Clock3,
  TrendingUp,
  Play,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { learningRepository } from "../services/learningRepository";
import { interviewService } from "../services/interviewService";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const AVATARS = [
  { id: "avatar-student", label: "Student", icon: GraduationCap, color: "bg-[#e8ddca]", foreground: "text-[#813d28]" },
  { id: "avatar-developer", label: "Developer", icon: Code2, color: "bg-[#dce8e1]", foreground: "text-[#315b45]" },
  { id: "avatar-thinker", label: "Thinker", icon: BrainCircuit, color: "bg-[#e7e0ef]", foreground: "text-[#70528b]" },
  { id: "avatar-explorer", label: "Explorer", icon: Rocket, color: "bg-[#f3e1d5]", foreground: "text-[#a7472c]" },
  { id: "avatar-reader", label: "Reader", icon: BookOpen, color: "bg-[#dce6ed]", foreground: "text-[#42677e]" },
  { id: "avatar-cat", label: "Cat", icon: Cat, color: "bg-[#eee1d5]", foreground: "text-[#906143]" },
  { id: "avatar-coffee", label: "Coffee", icon: Coffee, color: "bg-[#e8e0d5]", foreground: "text-[#73553c]" },
  { id: "avatar-classic", label: "Classic", icon: UserRound, color: "bg-[#e5e5df]", foreground: "text-[#5e6658]" },
];

function getRows(payload, possibleKeys = []) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  for (const key of possibleKeys) {
    if (Array.isArray(payload[key])) return payload[key];
  }

  if (payload.data) {
    return getRows(payload.data, possibleKeys);
  }

  return [];
}

function formatDate(date) {
  if (!date) return "Recently";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Recently";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function getFirstName(user) {
  const fullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "there";

  return fullName.trim().split(/\s+/)[0];
}

function getDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

// --------------------------------------------------
// Reusable components
// --------------------------------------------------

function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="font-mono text-[11px] tracking-[0.16em] text-[#66685F]">
          {eyebrow}
        </p>
        <h2 className="mt-2 font-mono text-xl tracking-tight text-ink sm:text-2xl">
          {title}
        </h2>
      </div>

      {action}
    </div>
  );
}

function StatCard({
  number,
  label,
  description,
  icon: Icon,
  accent,
  unavailable = false,
}) {
  const styles = {
    sage: {
      icon: "border-[#53664C]/30 bg-[#D0D9C6] text-[#53664C]",
      top: "border-t-[#53664C] bg-[#E3E8DB]",
    },
    teal: {
      icon: "border-[#A45D45]/30 bg-[#E8CBBE] text-[#873F2D]",
      top: "border-t-[#A45D45] bg-[#F1DFD7]",
    },
    lavender: {
      icon: "border-[#62546F]/30 bg-[#CFC3DC] text-[#62546F]",
      top: "border-t-[#62546F] bg-[#DDD5E5]",
    },
    amber: {
      icon: "border-[#78602F]/30 bg-[#DCCB9E] text-[#78602F]",
      top: "border-t-[#A68B4F] bg-[#F0E5C9]",
    },
  };

  const style = styles[accent];

  return (
    <div
      className={`border border-line border-t-2 ${style.top} min-w-0 p-5 transition-shadow hover:shadow-sm`}
    >
      <div className="flex items-start justify-between">
        <div
          className={`flex h-10 w-10 items-center justify-center border ${style.icon}`}
        >
          <Icon size={19} strokeWidth={1.6} />
        </div>

        <span className="font-mono text-[11px] tracking-wider text-[#66685F]">
          OVERVIEW
        </span>
      </div>

      <p className="mt-5 font-mono text-4xl font-medium tabular-nums tracking-tight text-ink">
        {unavailable ? "—" : number}
      </p>

      <p className="mt-1 text-sm font-medium text-ink">{label}</p>
      <p className="mt-1 text-xs text-[#66685F]">{description}</p>
    </div>
  );
}

function ActivityType({ accent, children }) {
  const styles = {
    sage: "bg-[#E3E8DB] text-[#53664C]",
    teal: "bg-[#F1DFD7] text-[#873F2D]",
    amber: "bg-[#F0E5C9] text-[#78602F]",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-1 font-mono text-[11px] ${styles[accent]}`}
    >
      {children}
    </span>
  );
}

// --------------------------------------------------
// Dashboard
// --------------------------------------------------

export default function Dashboard() {
  const { user } = useAuth();
  const [avatarId, setAvatarId] = useState("avatar-classic");
  const avatar = AVATARS.find((item) => item.id === avatarId) || AVATARS[7];
  const AvatarIcon = avatar.icon;

  useEffect(() => {
    let cancelled = false;
    setAvatarId("avatar-classic");
    if (!user?.id) return;

    async function loadAvatar() {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("avatar_url")
          .eq("id", user.id)
          .single();
        if (!cancelled && !error) {
          setAvatarId(data?.avatar_url || "avatar-classic");
        }
      } catch (error) {
        console.error("Unable to load dashboard avatar:", error);
      }
    }
    loadAvatar();
    return () => { cancelled = true; };
  }, [user?.id]);

  const [learningSessions, setLearningSessions] = useState([]);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [interviews, setInterviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [dataErrors, setDataErrors] = useState({
    learning: false,
    quizzes: false,
    interviews: false,
  });

  // ------------------------------------------------
  // Fetch dashboard data
  // ------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setDataErrors({
        learning: false,
        quizzes: false,
        interviews: false,
      });

      const results = await Promise.allSettled([
        learningRepository.getRecentSessions(50),
        learningRepository.getRecentQuizAttempts(50),
        supabase.auth.getSession(),
      ]);

      if (cancelled) return;

      const [sessionsResult, quizzesResult, authResult] = results;

      if (sessionsResult.status === "fulfilled") {
        setLearningSessions(
          getRows(sessionsResult.value, ["sessions", "learningSessions"])
        );
      } else {
        setLearningSessions([]);
      }

      if (quizzesResult.status === "fulfilled") {
        setQuizAttempts(
          getRows(quizzesResult.value, ["attempts", "quizAttempts"])
        );
      } else {
        setQuizAttempts([]);
      }

      let interviewRows = [];
      let interviewFailed = false;

      if (
        authResult.status === "fulfilled" &&
        authResult.value.data?.session?.access_token
      ) {
        try {
          const token = authResult.value.data.session.access_token;

          const interviewResult = await interviewService.getSessions(
            token,
            50
          );

          interviewRows = getRows(interviewResult, ["sessions"]);
        } catch (error) {
          console.error("Unable to load interview activity:", error);
          interviewFailed = true;
        }
      } else {
        interviewFailed = true;
      }

      if (cancelled) return;

      setInterviews(interviewRows);

      setDataErrors({
        learning: sessionsResult.status === "rejected",
        quizzes: quizzesResult.status === "rejected",
        interviews: interviewFailed,
      });

      setLoading(false);
    }

    loadDashboard().catch((error) => {
      console.error("Dashboard loading error:", error);

      if (!cancelled) {
        setDataErrors({
          learning: true,
          quizzes: true,
          interviews: true,
        });
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // ------------------------------------------------
  // Derived data
  // ------------------------------------------------

  const completedInterviews = useMemo(
    () =>
      interviews.filter(
        (item) =>
          item.displayStatus === "completed" ||
          item.status === "completed"
      ),
    [interviews]
  );

  const averageInterviewScore = useMemo(() => {
    const scores = completedInterviews
      .map((item) => Number(item.averageScore))
      .filter((score) => Number.isFinite(score));

    if (!scores.length) return null;

    return Math.round(
      scores.reduce((total, score) => total + score, 0) / scores.length
    );
  }, [completedInterviews]);

  const latestLearningSession = useMemo(() => {
    return [...learningSessions].sort(
      (a, b) =>
        new Date(b.started_at || b.created_at || 0) -
        new Date(a.started_at || a.created_at || 0)
    )[0];
  }, [learningSessions]);

  // ------------------------------------------------
  // Weekly activity
  // ------------------------------------------------

  const weeklyActivity = useMemo(() => {
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      days.push({
        key: getDateKey(date),
        label: date.toLocaleDateString("en-IN", {
          weekday: "short",
        }),
        learning: 0,
        quizzes: 0,
        interviews: 0,
      });
    }

    function addActivity(dateValue, type) {
      if (!dateValue) return;

      const date = new Date(dateValue);

      if (Number.isNaN(date.getTime())) return;

      const day = days.find((item) => item.key === getDateKey(date));

      if (day) day[type] += 1;
    }

    learningSessions.forEach((item) =>
      addActivity(item.started_at || item.created_at, "learning")
    );

    quizAttempts.forEach((item) =>
      addActivity(item.completed_at || item.created_at, "quizzes")
    );

    completedInterviews.forEach((item) =>
      addActivity(item.completed_at || item.created_at, "interviews")
    );

    return days;
  }, [learningSessions, quizAttempts, completedInterviews]);

  const weeklyTotal = weeklyActivity.reduce(
    (total, day) =>
      total + day.learning + day.quizzes + day.interviews,
    0
  );

  const maxActivity = Math.max(
    1,
    ...weeklyActivity.map(
      (day) => day.learning + day.quizzes + day.interviews
    )
  );

  // ------------------------------------------------
  // Recent activity
  // ------------------------------------------------

  const recentActivity = useMemo(() => {
    const activities = [
      ...learningSessions.map((item) => ({
        id: `learning-${item.id}`,
        title: item.concept || item.topic || "Learning session",
        subtitle: item.topic || "Learning",
        type: "Learning",
        date: item.started_at || item.created_at,
        icon: BookOpen,
        accent: "sage",
        to: "/learning",
      })),

      ...quizAttempts.map((item) => ({
        id: `quiz-${item.id}`,
        title: `${item.topic || "Learning"} quiz completed`,
        subtitle: `${
          item.percentage ?? item.score ?? 0
        }${item.percentage != null ? "%" : " points"} scored`,
        type: "Quiz",
        date: item.completed_at || item.created_at,
        icon: Brain,
        accent: "amber",
        to: "/learning/progress",
      })),

      ...completedInterviews.map((item) => ({
        id: `interview-${item.id}`,
        title: item.target_role || "Mock interview",
        subtitle:
          item.averageScore != null
            ? `Average score: ${item.averageScore}`
            : "Interview completed",
        type: "Interview",
        date: item.completed_at || item.created_at,
        icon: Video,
        accent: "teal",
        to: "/interview/history",
      })),
    ];

    return activities
      .sort(
        (a, b) =>
          new Date(b.date || 0) - new Date(a.date || 0)
      )
      .slice(0, 6);
  }, [learningSessions, quizAttempts, completedInterviews]);

  const firstName = getFirstName(user);

  const hasDataError = Object.values(dataErrors).some(Boolean);

  // ------------------------------------------------
  // Render
  // ------------------------------------------------

  return (
    <div className="space-y-10">

      {/* Welcome section */}

      <section className="relative overflow-hidden border border-line bg-[#E8E1D3]">
        <div className="relative z-10 grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="mb-5 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#53664C]" />
              <p className="font-mono text-[11px] tracking-[0.17em] text-[#53664C]">
                YOUR PREPAREWISE WORKSPACE
              </p>
            </div>

            <h1 className="font-mono text-3xl leading-tight tracking-tight text-ink sm:text-5xl">
              Welcome back,
              <br />
              <span className="text-[#53664C]">{firstName}.</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-[#66685F]">
              Your preparation is a journey, not a race. Pick up where you
              left off, explore something new, or put your knowledge to the
              test.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/learning"
                className="inline-flex items-center gap-2 bg-[#53664C] px-5 py-3 font-mono text-xs text-white transition hover:bg-[#40523A]"
              >
                <BookOpen size={15} />
                Continue learning
                <ArrowRight size={14} />
              </Link>

              <Link
                to="/interview"
                className="inline-flex items-center gap-2 border border-[#A45D45]/40 bg-[#F1DFD7] px-5 py-3 font-mono text-xs text-[#873F2D] transition hover:border-[#A45D45] hover:bg-[#E8CBBE]"
              >
                <Video size={15} />
                Start an interview
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          <div className={`hidden h-48 w-48 items-center justify-center rounded-full border border-current/20 ${avatar.color} ${avatar.foreground} lg:flex`}>
            <div className="flex h-36 w-36 items-center justify-center rounded-full border border-current/25 bg-white/25" role="img" aria-label={`${avatar.label} profile avatar`}>
              <AvatarIcon size={54} strokeWidth={1.3} aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-[#DCD3C2] px-6 py-3 sm:px-9">
          <span className="font-mono text-[11px] tracking-wider text-[#66685F]">
            LEARN / PRACTISE / IMPROVE
          </span>
          <span className="font-mono text-[11px] text-[#53664C]">
            YOUR JOURNEY CONTINUES
          </span>
        </div>
      </section>

      {/* Loading and errors */}

      {loading && (
        <div className="flex items-center gap-3 border border-line bg-[#FBF9F4] p-5">
          <LoaderCircle size={18} className="animate-spin text-[#53664C]" />
          <p className="text-sm text-[#66685F]">
            Gathering your learning activity...
          </p>
        </div>
      )}

      {!loading && hasDataError && (
        <div className="flex items-start gap-3 border border-[#A68B4F]/40 bg-[#F0E5C9] p-4">
          <CircleAlert size={18} className="mt-0.5 shrink-0 text-[#78602F]" />
          <div>
            <p className="text-sm font-medium text-ink">
              Some dashboard information couldn't be loaded.
            </p>
            <p className="mt-1 text-xs leading-5 text-[#66685F]">
              The available information is still displayed. Try refreshing
              the page to load the missing activity.
            </p>
          </div>
        </div>
      )}

      {/* Statistics */}

      <section>
        <SectionHeading
          eyebrow="YOUR PROGRESS AT A GLANCE"
          title="Activity overview"
          action={
            <span className="hidden items-center gap-1 font-mono text-[11px] text-[#66685F] sm:flex">
              <Activity size={12} />
              RECENT ACTIVITY
            </span>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            number={learningSessions.length}
            unavailable={loading || dataErrors.learning}
            label="Learning sessions"
            description="Recent learning activity"
            icon={BookOpen}
            accent="sage"
          />

          <StatCard
            number={completedInterviews.length}
            unavailable={loading || dataErrors.interviews}
            label="Completed interviews"
            description="Mock interviews completed"
            icon={Video}
            accent="teal"
          />

          <StatCard
            number={quizAttempts.length}
            unavailable={loading || dataErrors.quizzes}
            label="Quizzes completed"
            description="Knowledge checks attempted"
            icon={Brain}
            accent="amber"
          />

          <StatCard
            number={
              averageInterviewScore === null
                ? "—"
                : `${averageInterviewScore}%`
            }
            unavailable={
              loading ||
              dataErrors.interviews ||
              averageInterviewScore === null
            }
            label="Average interview score"
            description="Across completed interviews"
            icon={Target}
            accent="lavender"
          />
        </div>

        <p className="mt-3 font-mono text-[11px] text-[#66685F]">
          BASED ON YOUR 50 MOST RECENT RECORDS PER CATEGORY
        </p>
      </section>

      {/* Learning and weekly activity */}

      <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">

        {/* Continue learning */}

        <div>
          <SectionHeading
            eyebrow="PICK UP WHERE YOU LEFT OFF"
            title="Continue learning"
            action={
              <Link
                to="/learning"
                className="flex items-center gap-1 font-mono text-[11px] text-[#53664C] hover:underline"
              >
                LEARNING HUB <ArrowUpRight size={13} />
              </Link>
            }
          />

          <div className="flex min-h-[260px] flex-col border border-[#53664C]/30 bg-[#E3E8DB] p-6">
            {loading ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-sm text-[#66685F]">
                <LoaderCircle size={16} className="animate-spin text-[#53664C]" />
                Loading your learning activity...
              </div>
            ) : latestLearningSession ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-wider text-[#53664C]">
                    LATEST LEARNING SESSION
                  </span>
                  <BookOpen size={19} className="text-[#53664C]" />
                </div>

                <h3 className="mt-6 font-mono text-2xl leading-snug text-ink">
                  {latestLearningSession.topic || "Your learning journey"}
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#66685F]">
                  {latestLearningSession.concept
                    ? `Last concept: ${latestLearningSession.concept}`
                    : "Continue exploring your learning roadmap."}
                </p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-sage/20 pt-5">
                  <span className="font-mono text-[11px] text-[#66685F]">
                    LAST ACTIVE ·{" "}
                    {formatDate(
                      latestLearningSession.started_at ||
                        latestLearningSession.created_at
                    )}
                  </span>

                  <Link
                    to="/learning"
                    className="flex items-center gap-2 text-sm font-medium text-[#53664C] transition hover:gap-3"
                  >
                    Explore topic <ArrowRight size={15} />
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-wider text-[#53664C]">
                    YOUR NEXT STEP
                  </span>
                  <BookOpen size={19} className="text-[#53664C]" />
                </div>

                <h3 className="mt-6 font-mono text-xl text-ink">
                  Start your learning journey.
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#66685F]">
                  Choose a topic, explore concepts, and build your
                  understanding at your own pace.
                </p>

                <Link
                  to="/learning"
                  className="mt-auto flex items-center gap-2 pt-5 text-sm font-medium text-[#53664C]"
                >
                  Explore Learning Hub <ArrowRight size={15} />
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Weekly activity */}

        <div>
          <SectionHeading
            eyebrow="YOUR LAST SEVEN DAYS"
            title="Weekly activity"
          />

          <div className="flex min-h-[260px] flex-col border border-[#526B80]/25 bg-[#E0E7EB] p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[11px] tracking-wider text-[#66685F]">
                  TOTAL ACTIVITIES
                </p>
                <p className="mt-1 font-mono text-3xl text-ink">
                  {loading ? "—" : weeklyTotal}
                </p>
                <p className="mt-1 text-xs text-[#66685F]">
                  Across your preparation activities
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center border border-[#526B80]/30 bg-[#CDD9E1] text-[#526B80]">
                <TrendingUp size={19} />
              </div>
            </div>

            <div className="mt-auto flex h-28 items-end justify-between gap-2 pt-5">
              {weeklyActivity.map((day) => {
                const total =
                  day.learning + day.quizzes + day.interviews;

                const height = (total / maxActivity) * 100;

                return (
                  <div
                    key={day.key}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div className="flex h-full w-full items-end justify-center">
                      <div
                        className="flex w-full max-w-8 flex-col justify-end overflow-hidden"
                        style={{
                          height: `${Math.max(
                            total > 0 ? 12 : 5,
                            height
                          )}%`,
                        }}
                        title={`${total} activities`}
                      >
                        {day.interviews > 0 && (
                          <div
                            className="w-full bg-[#A45D45]"
                            style={{
                              height: `${(day.interviews / total) * 100}%`,
                            }}
                          />
                        )}

                        {day.quizzes > 0 && (
                          <div
                            className="w-full bg-[#A68B4F]"
                            style={{
                              height: `${(day.quizzes / total) * 100}%`,
                            }}
                          />
                        )}

                        {day.learning > 0 && (
                          <div
                            className="w-full bg-[#53664C]"
                            style={{
                              height: `${(day.learning / total) * 100}%`,
                            }}
                          />
                        )}
                      </div>
                    </div>

                    <span className="font-mono text-[11px] text-[#66685F]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3">
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#66685F]">
                <span className="h-2 w-2 bg-[#53664C]" />
                LEARNING
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#66685F]">
                <span className="h-2 w-2 bg-[#A68B4F]" />
                QUIZZES
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#66685F]">
                <span className="h-2 w-2 bg-[#A45D45]" />
                INTERVIEWS
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Recent activity */}

      <section>
        <SectionHeading
          eyebrow="YOUR RECENT JOURNEY"
          title="Recent activity"
          action={
            <Link
              to="/progress/learning"
              className="flex items-center gap-1 font-mono text-[11px] text-[#66685F] transition hover:text-[#53664C]"
            >
              VIEW PROGRESS <ArrowUpRight size={13} />
            </Link>
          }
        />

        <div className="border border-line bg-[#FBF9F4]">
          {loading ? (
            <div className="flex items-center justify-center gap-2 px-5 py-10 text-sm text-[#66685F]">
              <LoaderCircle size={16} className="animate-spin text-[#53664C]" />
              Loading recent activity...
            </div>
          ) : recentActivity.length > 0 ? (
            recentActivity.map((item, index) => {
              const Icon = item.icon;

              const colors = {
                sage: "bg-[#E3E8DB] text-[#53664C]",
                teal: "bg-[#F1DFD7] text-[#873F2D]",
                amber: "bg-[#F0E5C9] text-[#78602F]",
              };

              return (
                <Link
                  to={item.to}
                  key={item.id}
                  className={`group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[#E8E1D3] ${
                    index !== recentActivity.length - 1
                      ? "border-b border-line"
                      : ""
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center ${colors[item.accent]}`}
                  >
                    <Icon size={18} strokeWidth={1.6} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink transition-colors group-hover:text-[#53664C]">
                      {item.title}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <ActivityType accent={item.accent}>
                        {item.type}
                      </ActivityType>
                      <span className="truncate text-xs text-[#66685F]">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden font-mono text-[11px] text-[#66685F] sm:block">
                      {formatDate(item.date)}
                    </span>
                    <ArrowUpRight
                      size={15}
                      className="text-[#66685F] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#53664C]"
                    />
                  </div>
                </Link>
              );
            })
          ) : (
            <div className="px-5 py-12 text-center">
              <CalendarDays
                size={27}
                strokeWidth={1.2}
                className="mx-auto text-[#66685F]"
              />

              <p className="mt-3 font-mono text-sm text-ink">
                Your activity will appear here.
              </p>

              <p className="mt-2 text-xs text-[#66685F]">
                Start learning or practise an interview to see your progress.
              </p>

              <div className="mt-5 flex justify-center gap-3">
                <Link
                  to="/learning"
                  className="font-mono text-[11px] text-[#53664C] hover:underline"
                >
                  EXPLORE LEARNING
                </Link>
                <span className="text-line">/</span>
                <Link
                  to="/interview"
                  className="font-mono text-[11px] text-[#873F2D] hover:underline"
                >
                  PRACTISE INTERVIEW
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Closing panel */}

      <section className="relative overflow-hidden border border-line bg-[#E8E1ED] p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#62546F]/30 bg-[#CFC3DC] text-[#62546F]">
              <Sparkles size={20} />
            </div>

            <div>
              <p className="font-mono text-[11px] tracking-wider text-[#62546F]">
                THE PREPAREWISE APPROACH
              </p>

              <h3 className="mt-2 font-mono text-lg text-ink">
                Learn. Practise. Improve.
              </h3>

              <p className="mt-1 max-w-lg text-sm leading-6 text-[#66685F]">
                Build your knowledge, test your understanding, and develop
                confidence for your next opportunity.
              </p>
            </div>
          </div>

          <Link
            to="/interview"
            className="flex shrink-0 items-center gap-2 font-mono text-xs text-[#873F2D] transition hover:gap-3"
          >
            <Play size={14} />
            PRACTISE NOW
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>

      {/* Footer */}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="font-mono text-[11px] tracking-[0.12em] text-[#66685F]">
          PREPAREWISE / YOUR JOURNEY, YOUR PROGRESS
        </p>

        <p className="font-mono text-[11px] text-[#66685F]">
          MADE FOR CONTINUOUS LEARNING
        </p>
      </footer>
    </div>
  );
}
