
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  LoaderCircle,
  Search,
  Sparkles,
  GraduationCap,
  Layers3,
} from "lucide-react";
import { learningApi } from "../../services/LearningApi";

export default function LearningHub() {
  const navigate = useNavigate();
  const location = useLocation();

  const [savedRoadmap] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("preparewise_learning_roadmap") || "null"
      );
    } catch {
      return null;
    }
  });

  const [topic, setTopic] = useState(
    location.state?.topic || savedRoadmap?.topic || ""
  );
  const [activeTopic, setActiveTopic] = useState(
    location.state?.topic || savedRoadmap?.topic || ""
  );
  const [concepts, setConcepts] = useState(
    location.state?.concepts || savedRoadmap?.concepts || []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleGenerateConcepts(event) {
    event.preventDefault();

    const cleanTopic = topic.trim();
    if (!cleanTopic || loading) return;

    setLoading(true);
    setError("");
    setConcepts([]);
    setActiveTopic("");

    try {
      const result = await learningApi.extractConcepts(cleanTopic);
      const generatedConcepts = result.concepts ?? [];

      setActiveTopic(result.topic);
      setTopic(result.topic);
      setConcepts(generatedConcepts);

      sessionStorage.setItem(
        "preparewise_learning_roadmap",
        JSON.stringify({
          topic: result.topic,
          concepts: generatedConcepts,
        })
      );
    } catch (err) {
      setError(err.message || "Could not generate concepts.");
    } finally {
      setLoading(false);
    }
  }

  function openTopic(concept) {
    navigate(`/learning/${encodeURIComponent(concept.name)}`, {
      state: {
        topic: activeTopic,
        concept,
        concepts,
      },
    });
  }

  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl space-y-9 sm:space-y-12 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">

      {/* Page introduction */}
      <header className="relative overflow-hidden border-b border-line pb-8">
        <div className="relative z-10 max-w-3xl sm:pr-24">
          <div className="mb-6 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-sage" />
            <p className="font-mono text-[11px] tracking-[0.18em] text-sage">
              LEARNING STUDIO / 01
            </p>
          </div>

          <h1 className="font-mono text-3xl leading-[1.25] tracking-tight text-ink sm:text-5xl sm:leading-[1.2]">
            Learn something
            <br />
            <span className="text-sage">meaningful.</span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-7 text-[#66685F] sm:text-base">
            Choose a subject, explore its key concepts, and learn at your
            own pace with curated videos, interactive quizzes, and your
            personal AI tutor.
          </p>
        </div>

        <div className="pointer-events-none absolute -right-4 -top-8 hidden h-48 w-48 items-center justify-center rounded-full border border-sage/15 sm:flex">
          <div className="flex h-32 w-32 items-center justify-center rounded-full border border-sage/20">
            <GraduationCap
              size={46}
              strokeWidth={0.8}
              className="text-sage/70"
            />
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <span className="border border-line bg-[#E3E8DB] px-3 py-2 font-mono text-[11px] font-medium text-[#53664C]">
            01 / DISCOVER
          </span>
          <span className="border border-line bg-[#DDD5E5] px-3 py-2 font-mono text-[11px] font-medium text-[#62546F]">
            02 / UNDERSTAND
          </span>
          <span className="border border-line bg-[#DCCB9E] px-3 py-2 font-mono text-[11px] font-medium text-[#695326]">
            03 / PRACTISE
          </span>
        </div>
      </header>

      {/* Topic search */}
      <section>
        <div className="mb-5">
          <p className="font-mono text-[11px] tracking-[0.16em] text-[#66685F]">
            START WITH A SUBJECT
          </p>
          <h2 className="mt-2 font-mono text-xl tracking-tight text-ink sm:text-2xl">
            What would you like to explore?
          </h2>
        </div>

        <form
          onSubmit={handleGenerateConcepts}
          className="border border-line border-l-4 border-l-[#53664C] bg-[#E8E1D3] p-5 sm:p-7"
        >
          <label
            htmlFor="learning-topic"
            className="mb-3 block font-mono text-xs text-ink"
          >
            ENTER A TOPIC OR SUBJECT
          </label>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="group flex min-w-0 flex-1 items-center gap-3 border border-[#B9B7AA] bg-[#FBF9F4] px-4 transition-all duration-200 hover:border-[#53664C] focus-within:border-[#53664C] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#53664C]/15">
              <Search size={18} className="shrink-0 text-[#66685F] transition-colors duration-200 group-focus-within:text-[#53664C]" />

              <input
                id="learning-topic"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="e.g. Python OOP, DBMS, Machine Learning"
                className="min-w-0 flex-1 border-0 bg-transparent py-4 text-base text-ink !outline-none !ring-0 !shadow-none placeholder:text-[#66685F]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || !topic.trim()}
              className="inline-flex items-center justify-center gap-2 bg-sage px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#414F3B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Exploring...
                </>
              ) : (
                <>
                  <Sparkles size={17} />
                  Explore topic
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>

          <p className="mt-3 text-xs leading-5 text-[#66685F]">
            We'll organize your subject into key concepts to help you
            build understanding step by step.
          </p>
        </form>
      </section>

      {/* Error message */}
      {error && (
        <p
          role="alert"
          className="border border-rose/30 bg-rose/10 px-4 py-3 text-sm text-[#873F2D]"
        >
          {error}
        </p>
      )}

      {/* Generated roadmap */}
      {concepts.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Layers3 size={15} className="text-sage" />
                <p className="font-mono text-[11px] tracking-[0.16em] text-sage">
                  YOUR LEARNING ROADMAP
                </p>
              </div>

              <h2 className="font-mono text-2xl tracking-tight text-ink sm:text-3xl">
                {activeTopic}
              </h2>
            </div>

            <div className="border border-sage/30 bg-[#E3E8DB] px-4 py-3">
              <p className="font-mono text-[11px] text-[#66685F]">
                ROADMAP CONTENT
              </p>
              <p className="mt-1 font-mono text-sm text-ink">
                {String(concepts.length).padStart(2, "0")} concepts
              </p>
            </div>
          </div>

          <p className="text-sm text-[#66685F]">
            Select a concept to open its learning workspace.
          </p>

          <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {concepts.map((concept, index) => (
              <button
                key={`${concept.name}-${index}`}
                type="button"
                onClick={() => openTopic(concept)}
                className="group flex min-h-56 min-w-0 flex-col border border-line border-t-2 border-t-[#53664C] bg-[#FBF9F4] p-5 text-left transition-all duration-300 hover:-translate-y-1 hover:border-sage hover:shadow-md hover:shadow-sage/10 focus-visible:ring-2 focus-visible:ring-sage sm:p-6 [&:nth-child(3n+2)]:border-t-[#526B80] [&:nth-child(3n+2)]:bg-[#E0E7EB] [&:nth-child(3n+3)]:border-t-[#62546F] [&:nth-child(3n+3)]:bg-[#EAE4EE]"
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-3xl font-medium text-[#53664C]">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <ArrowRight
                    size={19}
                    className="mt-1 text-sage transition-transform duration-200 group-hover:translate-x-1"
                  />
                </div>

                <div className="mt-5 mb-5">
                  <h3 className="break-words font-mono text-lg font-medium leading-7 text-ink">
                    {concept.name}
                  </h3>

                  <p className="mt-3 break-words text-sm leading-6 text-[#66685F]">
                    {concept.description}
                  </p>
                </div>

                <div className="mt-auto flex items-center gap-2 border-t border-line pt-5">
                  <BookOpen size={15} className="text-sage" />
                  <span className="font-mono text-[11px] tracking-wide text-sage">
                    OPEN LEARNING SPACE
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {!activeTopic && !loading && (
        <section className="relative overflow-hidden border border-sage/30 border-l-4 border-l-[#53664C] bg-[#E3E8DB] p-6 sm:p-9">
          <div className="relative z-10 max-w-2xl">
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-sage" />
              <p className="font-mono text-[11px] tracking-[0.16em] text-sage">
                LEARN WITH PURPOSE
              </p>
            </div>

            <h2 className="mt-4 font-mono text-2xl leading-snug tracking-tight text-ink sm:text-3xl">
              Understand the concepts,
              <br />
              not just the answers.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-[#66685F]">
              Every subject has a foundation worth understanding.
              Start with a topic and we'll organize it into concepts
              you can study individually, discuss with an AI tutor,
              and practise through quizzes.
            </p>
          </div>

          <GraduationCap
            size={120}
            strokeWidth={0.7}
            className="pointer-events-none absolute -bottom-7 -right-5 hidden text-sage/20 sm:block"
          />
        </section>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-3 border border-[#BDAA78] bg-[#DCCB9E]/40 px-5 py-5">
          <LoaderCircle size={19} className="animate-spin text-[#78602F]" />
          <div>
            <p className="font-mono text-xs text-ink">
              BUILDING YOUR ROADMAP
            </p>
            <p className="mt-1 text-xs text-[#66685F]">
              Organizing the key concepts for your subject...
            </p>
          </div>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="font-mono text-[11px] tracking-[0.12em] text-[#66685F]">
          PREPAREWISE / LEARNING STUDIO
        </p>
        <p className="font-mono text-[11px] text-[#66685F]">
          KNOWLEDGE BUILT STEP BY STEP
        </p>
      </footer>
    </main>
  );
}
