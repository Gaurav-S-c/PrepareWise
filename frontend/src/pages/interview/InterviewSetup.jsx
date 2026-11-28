
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BriefcaseBusiness,
  FileText,
  ArrowRight,
  LoaderCircle,
  ListChecks,
  Sparkles,
  Clock3,
  MessageSquare,
  Target,
} from "lucide-react";
import { useInterviewSession } from "../../hooks/interview/useInterviewSession";

const SETUP_STORAGE_KEY = "preparewise_interview_setup";

const getSavedSetup = () => {
  try {
    const saved = sessionStorage.getItem(SETUP_STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

const QUESTION_OPTIONS = [
  { value: 5, followUps: 3, duration: "10–15 min", level: "Quick practice" },
  { value: 7, followUps: 3, duration: "15–20 min", level: "Balanced" },
  { value: 10, followUps: 5, duration: "20–30 min", level: "Deep practice" },
];

export default function InterviewSetup() {
  const navigate = useNavigate();
  const { startInterview, loading, error } = useInterviewSession();

  const [targetRole, setTargetRole] = useState(() => {
    return getSavedSetup().targetRole ?? "";
  });

  const [jobDescription, setJobDescription] = useState(() => {
    return getSavedSetup().jobDescription ?? "";
  });

  const [numberOfQuestions, setNumberOfQuestions] = useState(() => {
    const saved = getSavedSetup().numberOfQuestions;
    return QUESTION_OPTIONS.some((option) => option.value === saved)
      ? saved
      : 5;
  });

  const [formError, setFormError] = useState("");

  useEffect(() => {
    sessionStorage.setItem(
      SETUP_STORAGE_KEY,
      JSON.stringify({
        targetRole,
        jobDescription,
        numberOfQuestions,
      })
    );
  }, [targetRole, jobDescription, numberOfQuestions]);

  const maxFollowUps =
    QUESTION_OPTIONS.find(
      (option) => option.value === numberOfQuestions
    )?.followUps ?? 3;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!targetRole.trim()) {
      setFormError("Please enter the target job role.");
      return;
    }

    if (!jobDescription.trim()) {
      setFormError("Please paste the job description.");
      return;
    }

    if (jobDescription.trim().length < 30) {
      setFormError("Please provide a more detailed job description.");
      return;
    }

    try {
      const result = await startInterview({
        targetRole: targetRole.trim(),
        jobDescription: jobDescription.trim(),
        numberOfQuestions,
        maxFollowUps,
      });

      sessionStorage.removeItem(SETUP_STORAGE_KEY);

      navigate(`/interview/${result.session.id}`, {
        state: {
          session: result.session,
          questions: result.questions,
        },
      });
    } catch (err) {
      setFormError(err.message || "Could not prepare your interview.");
    }
  };

  return (
    <main className="min-h-screen min-w-0 bg-paper px-5 py-9 text-ink sm:px-8 lg:py-12">
      <div className="mx-auto w-full min-w-0 max-w-5xl">

        {/* Header */}
        <header className="mb-10 border-b border-line pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A45D45]">
              PREPAREWISE / INTERVIEW STUDIO
            </p>

            <span className="inline-flex items-center gap-2 border border-[#A45D45]/30 bg-[#A45D45]/8 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#A45D45]">
              <span className="h-1.5 w-1.5 bg-[#A45D45]" />
              AI-powered practice
            </span>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_220px] lg:items-end">
            <div>
              <p className="mb-3 font-mono text-[13px] text-[#66685F]">
                01 — CONFIGURE YOUR SESSION
              </p>

              <h1 className="max-w-2xl font-mono text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
                Prepare for your next
                <span className="block text-[#A45D45]">opportunity.</span>
              </h1>

              <p className="mt-5 max-w-xl text-[15px] leading-7 text-[#66685F]">
                Build an interview around the role you're targeting. Add the
                job description, choose your session length, and let PrepareWise
                create a focused practice experience.
              </p>
            </div>

            <div className="hidden border-l border-line pl-5 lg:block">
              <Sparkles size={19} className="text-[#62546F]" />
              <p className="mt-4 font-mono text-2xl text-ink">01 / 03</p>
              <p className="mt-1 text-[13px] leading-5 text-[#66685F]">
                Set up your personalized interview
              </p>
            </div>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="space-y-7">

          {/* Target role */}
          <section className="border border-line bg-[#FBF9F4]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-7 bg-[#E0E7EB]/45">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#E0E7EB] text-[#526B80]">
                  <BriefcaseBusiness size={17} />
                </div>

                <div>
                  <p className="font-mono text-[13px] font-medium uppercase tracking-wider text-ink">
                    Target role
                  </p>
                  <p className="mt-1 text-[13px] text-[#66685F]">
                    Define your interview destination
                  </p>
                </div>
              </div>

              <span className="font-mono text-[11px] text-[#66685F]">
                01
              </span>
            </div>

            <div className="p-5 sm:p-7">
              <label
                htmlFor="targetRole"
                className="mb-2 block text-[13px] font-medium text-ink"
              >
                Job title <span className="text-rose">*</span>
              </label>

              <input
                id="targetRole"
                type="text"
                value={targetRole}
                onChange={(event) => setTargetRole(event.target.value)}
                placeholder="e.g. Backend Developer, AI Engineer, Data Analyst"
                className="w-full border border-line bg-paper/60 px-4 py-3.5 text-base text-ink outline-none transition placeholder:text-[#66685F] focus:border-[#526B80] focus:bg-white"
                required
              />

              <p className="mt-2 text-[11px] leading-5 text-[#66685F]">
                Use the job title you're applying for or want to practice.
              </p>
            </div>
          </section>

          {/* Job description */}
          <section className="border border-line bg-[#FBF9F4]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-7 bg-[#DDD5E5]/45">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#DDD5E5] text-[#62546F]">
                  <FileText size={17} />
                </div>

                <div>
                  <p className="font-mono text-[13px] font-medium uppercase tracking-wider text-ink">
                    Job description
                  </p>
                  <p className="mt-1 text-[13px] text-[#66685F]">
                    Give your interview the right context
                  </p>
                </div>
              </div>

              <span className="font-mono text-[11px] text-[#66685F]">
                02
              </span>
            </div>

            <div className="p-5 sm:p-7">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="jobDescription"
                  className="text-[13px] font-medium text-ink"
                >
                  Paste the complete job description{" "}
                  <span className="text-rose">*</span>
                </label>

                <span className="font-mono text-[11px] text-[#66685F]">
                  {jobDescription.length} CHARACTERS
                </span>
              </div>

              <textarea
                id="jobDescription"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                placeholder="Paste the job responsibilities, required skills, qualifications and other details here..."
                rows={9}
                className="w-full resize-y border border-line bg-paper/60 px-4 py-4 text-base leading-7 text-ink outline-none transition placeholder:text-[#66685F] focus:border-[#62546F] focus:bg-white"
                required
              />

              <div className="mt-3 flex items-start gap-2 text-[13px] leading-5 text-[#66685F]">
                <Target size={14} className="mt-0.5 shrink-0 text-[#62546F]" />
                <p>
                  Include responsibilities, technical requirements, and
                  preferred skills for more relevant questions.
                </p>
              </div>
            </div>
          </section>

          {/* Interview length */}
          <section className="border border-line bg-[#FBF9F4]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-7 bg-[#DCCB9E]/45">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#DCCB9E]/60 text-[#78602F]">
                  <ListChecks size={17} />
                </div>

                <div>
                  <p className="font-mono text-[13px] font-medium uppercase tracking-wider text-ink">
                    Interview length
                  </p>
                  <p className="mt-1 text-[13px] text-[#66685F]">
                    Choose the depth of your practice
                  </p>
                </div>
              </div>

              <span className="font-mono text-[11px] text-[#66685F]">
                03
              </span>
            </div>

            <div className="p-5 sm:p-7">
              <div className="grid min-w-0 gap-3 md:grid-cols-3">
                {QUESTION_OPTIONS.map((option, index) => {
                  const selected = numberOfQuestions === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setNumberOfQuestions(option.value)}
                      aria-pressed={selected}
                      className={`relative min-w-0 border p-4 text-left transition sm:p-5 ${
                        selected
                          ? "border-[#A45D45] bg-[#A45D45]/10 ring-1 ring-[#A45D45]"
                          : "border-line bg-paper hover:border-[#A45D45]/60 hover:bg-[#E8E1D3]"
                      }`}
                    >
                      {selected && (
                        <span className="absolute right-3 top-3 h-2 w-2 bg-[#A45D45]" />
                      )}

                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#66685F]">
                        OPTION 0{index + 1}
                      </p>

                      <p className="mt-4 font-mono text-4xl font-medium tabular-nums text-ink">
                        {option.value}
                      </p>

                      <p className="mt-1 text-[13px] text-[#66685F]">
                        Main questions
                      </p>

                      <div className="mt-5 space-y-2 border-t border-line pt-4">
                        <div className="flex items-center gap-2 text-[13px] text-[#66685F]">
                          <MessageSquare size={13} className="text-[#62546F]" />
                          Up to {option.followUps} follow-ups
                        </div>

                        <div className="flex items-center gap-2 text-[13px] text-[#66685F]">
                          <Clock3 size={13} className="text-[#78602F]" />
                          {option.duration}
                        </div>
                      </div>

                      <p
                        className={`mt-4 font-mono text-[11px] uppercase tracking-wider ${
                          selected ? "text-[#A45D45]" : "text-[#66685F]"
                        }`}
                      >
                        {selected ? "SELECTED" : option.level}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex items-start gap-3 border-l-2 border-[#78602F] bg-[#DCCB9E]/35 px-4 py-3.5">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-[#78602F]" />
                <div>
                  <p className="text-[13px] font-medium text-ink">
                    Your session configuration
                  </p>
                  <p className="mt-1 text-[13px] leading-6 text-[#66685F]">
                    {numberOfQuestions} main questions with up to{" "}
                    {maxFollowUps} follow-up questions based on your answers.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Errors */}
          {(formError || error) && (
            <div
              role="alert"
              className="flex items-start gap-3 border border-rose/30 bg-rose/5 px-4 py-3.5 text-sm text-rose"
            >
              <span className="mt-0.5 h-2 w-2 shrink-0 bg-rose" />
              {formError || error}
            </div>
          )}

          {/* Submit */}
          <div className="border-t border-line pt-6">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 bg-[#A45D45] px-6 py-4 font-mono text-[13px] font-medium uppercase tracking-wider text-paper transition hover:bg-[#854632] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Preparing your interview...
                </>
              ) : (
                <>
                  Generate interview & continue
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <p className="mt-4 text-center text-[11px] leading-5 text-[#66685F]">
              Your questions will be generated using your job description.
              Your setup is temporarily saved in this browser session.
            </p>
          </div>
        </form>

        <footer className="mt-10 border-t border-line pt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#66685F]">
            PREPAREWISE / INTERVIEW STUDIO / SETUP
          </p>
        </footer>
      </div>
    </main>
  );
}
