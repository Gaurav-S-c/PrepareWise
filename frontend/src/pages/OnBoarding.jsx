
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  BrainCircuit,
  ChartNoAxesCombined,
  CheckCircle2,
  GraduationCap,
  Mic2,
  PlayCircle,
  Sparkles,
  Target,
} from "lucide-react";

const features = [
  {
    number: "01",
    title: "Learn beyond the basics.",
    description:
      "Explore technical concepts through structured explanations, curated learning videos, and an AI tutor that helps you understand difficult topics.",
    detail: "LEARNING HUB",
    icon: BookOpen,
    accent: "sage",
    tags: ["Concept learning", "AI tutor", "Video resources"],
  },
  {
    number: "02",
    title: "Practice like the real thing.",
    description:
      "Take AI-powered mock interviews with questions tailored to your target role. Practice answering aloud and get meaningful feedback.",
    detail: "AI MOCK INTERVIEWS",
    icon: Mic2,
    accent: "teal",
    tags: ["Role-based questions", "Voice responses", "Answer evaluation"],
  },
  {
    number: "03",
    title: "Understand your performance.",
    description:
      "Review quiz results, interview feedback, and your preparation history. Know what is going well and where you can improve.",
    detail: "PROGRESS & INSIGHTS",
    icon: ChartNoAxesCombined,
    accent: "lavender",
    tags: ["Learning progress", "Interview history", "Performance feedback"],
  },
  {
    number: "04",
    title: "Keep useful resources close.",
    description:
      "Bookmark concepts and learning resources so you can return to important material whenever you need it.",
    detail: "PERSONAL LIBRARY",
    icon: Bookmark,
    accent: "amber",
    tags: ["Saved concepts", "Video resources", "Quick access"],
  },
];

const problems = [
  "Learning resources scattered across different platforms.",
  "No clear way to turn theoretical knowledge into practice.",
  "Practicing interviews without knowing what needs improvement.",
];

function SectionLabel({ number, children, color = "text-sage" }) {
  return (
    <div className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.18em] ${color}`}>
      <span>{number}</span>
      <span className="h-px w-8 bg-current opacity-40" />
      <span>{children}</span>
    </div>
  );
}

function FeatureCard({ feature }) {
  const Icon = feature.icon;

  const styles = {
    sage: {
      background: "bg-[#E3E8DB]",
      icon: "text-sage",
      label: "text-sage",
      tag: "border-[#C9D8CA] text-[#53664C]",
    },
    teal: {
      background: "bg-[#F1DFD7]",
      icon: "text-[#873F2D]",
      label: "text-[#873F2D]",
      tag: "border-[#D6B4A7] text-[#873F2D]",
    },
    lavender: {
      background: "bg-[#E0E7EB]",
      icon: "text-[#526B80]",
      label: "text-[#526B80]",
      tag: "border-[#B9C9D3] text-[#526B80]",
    },
    amber: {
      background: "bg-[#F0E5C9]",
      icon: "text-[#78602F]",
      label: "text-[#78602F]",
      tag: "border-[#E4D4BA] text-[#78602F]",
    },
  };

  const style = styles[feature.accent];

  return (
    <article className="group flex h-full flex-col border border-line bg-[#FBF9F4] transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className={`${style.background} flex h-48 items-center justify-center border-b border-line`}>
        <div className="flex h-24 w-24 items-center justify-center border border-[#292B26]/15 bg-white/50 transition-transform duration-300 group-hover:scale-105">
          <Icon size={42} strokeWidth={1.2} className={style.icon} />
        </div>
        <span className="absolute" />
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className={`font-mono text-[11px] uppercase tracking-[0.16em] ${style.label}`}>
          {feature.number} / {feature.detail}
        </div>

        <h3 className="mt-4 font-mono text-xl leading-snug text-ink">
          {feature.title}
        </h3>

        <p className="mt-3 text-sm leading-7 text-[#55584F]">
          {feature.description}
        </p>

        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          {feature.tags.map((tag) => (
            <span
              key={tag}
              className={`border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide ${style.tag}`}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function Onboarding() {
  return (
    <main className="min-h-screen overflow-hidden bg-paper text-ink">

      {/* Navigation */}
      <nav className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 border-b border-line px-6 py-5 sm:px-10 lg:px-16">
        <Link to="/" className="font-mono text-lg font-semibold tracking-tight">
          <span className="text-sage">P.</span> PrepareWise
        </Link>

        <div className="hidden items-center gap-8 font-mono text-[11px] uppercase tracking-widest text-[#55584F] md:flex">
          <a href="#approach" className="transition hover:text-sage">Our approach</a>
          <a href="#features" className="transition hover:text-sage">Features</a>
          <a href="#why-preparewise" className="transition hover:text-sage">Why us</a>
        </div>

        <Link to="/signup" className="inline-flex shrink-0 items-center gap-2 bg-[#53664C] px-4 py-3 font-mono text-xs font-medium !text-white transition hover:bg-[#414F3B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#53664C]">Get started <ArrowUpRight size={13} /></Link>
      </nav>

      {/* Hero */}
      <section className="relative mx-auto grid lg:min-h-[620px] max-w-[1440px] items-center gap-10 px-6 py-14 sm:px-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-16 lg:py-20">
        <div className="relative z-10">
          <SectionLabel number="00" color="text-sage">
            A better way to prepare
          </SectionLabel>

          <h1 className="mt-8 max-w-3xl font-mono text-4xl leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl">
            Your potential deserves
            <span className="text-sage"> better preparation.</span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-[#55584F]">
            Learning new concepts and preparing for interviews shouldn't feel
            like two disconnected journeys. PrepareWise brings them together
            in one focused space, helping you learn, practice, and improve.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-5">
            <a
              href="#approach"
              className="inline-flex items-center gap-3 bg-[#53664C] px-6 py-4 font-mono text-sm !text-white transition hover:bg-[#414F3B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#53664C]"
            >
              Discover PrepareWise <ArrowDown size={15} />
            </a>

            <span className="font-mono text-[11px] uppercase tracking-widest text-[#66685F]">
              LEARN / PRACTICE / IMPROVE
            </span>
          </div>
        </div>

        {/* Editorial visual */}
        <div className="relative mx-auto w-full max-w-lg">
          <div className="relative min-h-[390px] border border-line bg-[#E8E1D3] p-5 sm:p-8">
            <div className="absolute left-5 top-5 font-mono text-[11px] uppercase tracking-widest text-sage">
              THE PREPAREWISE METHOD
            </div>

            <div className="flex flex-col justify-center gap-4 pb-10 pt-10">
              <div className="flex items-center gap-4 border border-[#C8D8CA] bg-paper p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#E3E8DB] text-sage">
                  <BookOpen size={23} />
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-sage">01 / Learn</p>
                  <p className="mt-1 text-sm text-ink">Build your understanding</p>
                </div>
                <CheckCircle2 className="ml-auto shrink-0 text-sage" size={18} />
              </div>

              <div className="ml-2 flex items-center gap-3 border border-[#D6B4A7] bg-paper p-5 sm:ml-12">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#F1DFD7] text-[#873F2D]">
                  <Mic2 size={23} />
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-[#873F2D]">02 / Practice</p>
                  <p className="mt-1 text-sm text-ink">Put your knowledge to work</p>
                </div>
                <CheckCircle2 className="ml-auto shrink-0 text-[#873F2D]" size={18} />
              </div>

              <div className="ml-4 flex items-center gap-3 border border-[#B9C9D3] bg-paper p-5 sm:ml-16">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#E0E7EB] text-[#526B80]">
                  <Target size={23} />
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-[#526B80]">03 / Improve</p>
                  <p className="mt-1 text-sm text-ink">Move forward with clarity</p>
                </div>
                <CheckCircle2 className="ml-auto shrink-0 text-[#526B80]" size={18} />
              </div>
            </div>

            <span className="absolute bottom-5 right-5 font-mono text-[11px] text-[#66685F]">
              A CONTINUOUS JOURNEY — 01
            </span>
          </div>

          <div className="absolute -bottom-5 left-0 flex items-center gap-3 border border-line bg-paper px-4 py-3 shadow-sm sm:-left-4">
            <Sparkles size={17} className="text-[#78602F]" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#45483F]">
              One connected workspace
            </span>
          </div>
        </div>
      </section>

      {/* The problem */}
      <section id="approach" className="scroll-mt-6 border-y border-line bg-[#E8E1D3]">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-6 py-16 sm:px-10 lg:grid-cols-2 lg:px-16 lg:py-24">
          <div>
            <SectionLabel number="01" color="text-[#873F2D]">
              The challenge
            </SectionLabel>

            <h2 className="mt-7 max-w-xl font-mono text-3xl leading-tight sm:text-4xl">
              Preparing for your future shouldn't be this scattered.
            </h2>

            <p className="mt-6 max-w-lg text-base leading-8 text-[#55584F]">
              Students often use one platform to learn, another to practice,
              and somewhere else to track their progress. The result? A lot of
              effort without a clear picture of how everything connects.
            </p>
          </div>

          <div className="space-y-0">
            {problems.map((problem, index) => (
              <div key={problem} className="flex gap-5 border-b border-line py-6 first:border-t">
                <span className="font-mono text-xs text-[#873F2D]">
                  0{index + 1}
                </span>
                <p className="max-w-md text-sm leading-7 text-[#45483F]">
                  {problem}
                </p>
              </div>
            ))}

            <div className="mt-7 flex items-center gap-3 font-mono text-[11px] uppercase tracking-widest text-sage">
              <ArrowRight size={15} />
              There's a more connected way.
            </div>
          </div>
        </div>
      </section>

      {/* Our solution */}
      <section className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10 lg:px-16 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <SectionLabel number="02" color="text-[#873F2D]">
              Our approach
            </SectionLabel>

            <h2 className="mt-7 font-mono text-3xl leading-tight sm:text-4xl">
              Learn it. Practice it. Get better at it.
            </h2>

            <p className="mt-6 text-base leading-8 text-[#55584F]">
              PrepareWise connects the process of learning with the process of
              performing. Build your understanding, apply what you know in
              interview practice, and use feedback to decide what to work on
              next.
            </p>
          </div>

          <div className="grid gap-px border border-line bg-line sm:grid-cols-3">
            <div className="bg-[#E3E8DB] p-6 sm:p-7">
              <BookOpen size={25} className="text-sage" />
              <p className="mt-8 font-mono text-xs uppercase tracking-widest text-sage">01</p>
              <h3 className="mt-3 font-mono text-lg">Learn</h3>
              <p className="mt-3 text-xs leading-6 text-[#55584F]">
                Explore topics and strengthen your fundamentals.
              </p>
            </div>

            <div className="bg-[#F1DFD7] p-6 sm:p-7">
              <Mic2 size={25} className="text-[#873F2D]" />
              <p className="mt-8 font-mono text-xs uppercase tracking-widest text-[#873F2D]">02</p>
              <h3 className="mt-3 font-mono text-lg">Practice</h3>
              <p className="mt-3 text-xs leading-6 text-[#55584F]">
                Test your knowledge through mock interviews and quizzes.
              </p>
            </div>

            <div className="bg-[#E0E7EB] p-6 sm:p-7">
              <Target size={25} className="text-[#526B80]" />
              <p className="mt-8 font-mono text-xs uppercase tracking-widest text-[#526B80]">03</p>
              <h3 className="mt-3 font-mono text-lg">Improve</h3>
              <p className="mt-3 text-xs leading-6 text-[#55584F]">
                Review feedback and focus on your next steps.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-6 border-y border-line bg-[#F0E5C9]/40">
        <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10 lg:px-16 lg:py-24">
          <div className="max-w-2xl">
            <SectionLabel number="03" color="text-sage">
              What you can do here
            </SectionLabel>

            <h2 className="mt-7 font-mono text-3xl leading-tight sm:text-4xl">
              Everything you need. Connected in one place.
            </h2>

            <p className="mt-5 text-base leading-8 text-[#55584F]">
              From understanding your first concept to reviewing your latest
              mock interview, every part of your preparation has a place here.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => (
              <FeatureCard key={feature.number} feature={feature} />
            ))}
          </div>

          {/* Additional tools */}
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div className="flex items-start gap-5 border border-line bg-paper p-6 sm:p-8">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#DDD5E5] text-[#62546F]">
                <BrainCircuit size={24} />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#62546F]">
                  AI-powered assistance
                </p>
                <h3 className="mt-2 font-mono text-lg">Your learning companion.</h3>
                <p className="mt-2 text-sm leading-7 text-[#55584F]">
                  Get explanations, explore concepts and ask questions when
                  something doesn't make sense.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-5 border border-line bg-paper p-6 sm:p-8">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#F0E5C9] text-[#78602F]">
                <PlayCircle size={24} />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#78602F]">
                  Learn at your pace
                </p>
                <h3 className="mt-2 font-mono text-lg">Resources that stay useful.</h3>
                <p className="mt-2 text-sm leading-7 text-[#55584F]">
                  Learn through videos, revisit saved material and test your
                  understanding with topic-based quizzes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why PrepareWise */}
      <section id="why-preparewise" className="scroll-mt-6 mx-auto max-w-[1440px] px-6 py-16 sm:px-10 lg:px-16 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <SectionLabel number="04" color="text-[#78602F]">
              Why PrepareWise
            </SectionLabel>

            <h2 className="mt-7 max-w-xl font-mono text-3xl leading-tight sm:text-4xl">
              Because preparation is more than collecting information.
            </h2>

            <p className="mt-6 max-w-lg text-base leading-8 text-[#55584F]">
              Knowing a concept and confidently explaining it are two different
              things. PrepareWise helps bring those two sides closer together
              through a connected learning and practice experience.
            </p>
          </div>

          <div className="border border-line bg-[#E3E8DB] p-7 sm:p-10">
            <p className="font-mono text-[11px] uppercase tracking-widest text-sage">
              A different way to prepare
            </p>

            <div className="mt-8 space-y-6">
              {[
                "Spend less time switching between disconnected tools.",
                "Connect what you learn with how you perform.",
                "Use feedback to identify areas that need attention.",
                "Keep your preparation history and resources organized.",
              ].map((item, index) => (
                <div key={item} className="flex items-start gap-4">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-sage" />
                  <p className="text-sm leading-7 text-[#45483F]">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-line bg-[#DDD5E5] text-ink">
        <div className="mx-auto max-w-[1440px] px-6 py-16 text-center sm:px-10 lg:px-16 lg:py-24">
          <SectionLabel number="05" color="text-[#62546F]">
            Your next chapter starts here
          </SectionLabel>

          <h2 className="mx-auto mt-8 max-w-3xl font-mono text-3xl leading-tight sm:text-5xl">
            You've got goals.
            <br />
            <span className="text-[#62546F]">Let's prepare for them.</span>
          </h2>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-[#55584F]">
            Your learning, practice and progress — all in one place. Take the
            next step and make your preparation count.
          </p>

          <Link to="/signup" className="mt-8 inline-flex items-center gap-3 bg-[#53664C] px-7 py-4 font-mono text-sm font-medium !text-white transition hover:bg-[#414F3B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#53664C]">
            Explore PrepareWise
            <ArrowRight size={16} />
            </Link>

          <div className="mt-14 border-t border-[#BEB3CA] pt-6">
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <span className="font-mono text-xs font-semibold tracking-tight">
                <span className="text-[#62546F]">P.</span> PrepareWise
              </span>
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#55584F]">
                LEARN WITH PURPOSE. PREPARE WITH CONFIDENCE.
              </span>
              <span className="font-mono text-[11px] text-[#55584F]">
                © PREPAREWISE
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
