
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import signUpImage from "../../assets/signUp.png";

export default function Signup() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        navigate("/dashboard", { replace: true });
      } else {
        setMessage(
          "Account created. Check your email to confirm your account, then sign in."
        );
      }
    } catch (err) {
      setError(err.message || "Unable to create your account. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh w-full min-w-0 bg-paper text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">

      {/* Signup form — left side */}
      <section className="flex min-h-dvh min-w-0 items-center justify-center px-5 py-8 sm:px-10 lg:px-12 xl:px-16">
        <div className="w-full min-w-0 max-w-md">

          {/* Mobile brand */}
          <div className="mb-7 flex flex-wrap items-center justify-between gap-3 lg:hidden">
            <Link
              to="/"
              className="font-mono text-sm font-semibold tracking-tight"
            >
              <span className="text-sage">P.</span> PrepareWise
            </Link>

            <span className="font-mono text-[11px] uppercase tracking-widest text-ink/70">
              Account / 03
            </span>
          </div>

          {/* Heading */}
          <div className="mb-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sage">
              Begin your journey
            </p>

            <h1 className="mt-3 font-mono text-3xl leading-tight tracking-tight sm:text-4xl">
              Your next chapter
              <br />
              starts here.
            </h1>

            <p className="mt-3 max-w-sm text-[15px] leading-6 text-ink/75">
              Create your account and build a learning journey that moves
              you closer to your goals.
            </p>
          </div>

          {/* Signup form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block font-mono text-[11px] uppercase tracking-widest text-ink/70"
              >
                Full name
              </label>

              <input
                id="fullName"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your full name"
                className="w-full min-w-0 border border-line bg-white/50 px-4 py-3 text-base text-ink transition placeholder:text-ink/50 focus:border-sage focus:bg-white/80 focus:ring-1 focus:ring-sage"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block font-mono text-[11px] uppercase tracking-widest text-ink/70"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full min-w-0 border border-line bg-white/50 px-4 py-3 text-base text-ink transition placeholder:text-ink/50 focus:border-sage focus:bg-white/80 focus:ring-1 focus:ring-sage"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block font-mono text-[11px] uppercase tracking-widest text-ink/70"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                className="w-full min-w-0 border border-line bg-white/50 px-4 py-3 text-base text-ink transition placeholder:text-ink/50 focus:border-sage focus:bg-white/80 focus:ring-1 focus:ring-sage"
              />

              <p className="mt-2 font-mono text-[11px] tracking-wide text-ink/70">
                MINIMUM 8 CHARACTERS
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="break-words border border-[#A45D45]/30 bg-[#A45D45]/10 px-4 py-3 text-sm text-[#A45D45]"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="break-words border border-sage/30 bg-sage/10 px-4 py-3 text-sm leading-6 text-sage"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-between bg-sage px-5 py-3.5 font-mono text-sm text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {loading ? "Creating account..." : "Create your account"}
              </span>

              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <div className="my-6 border-t border-line" />

          <p className="text-center text-sm text-ink/75">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-sage transition hover:text-teal"
            >
              Sign in <ArrowUpRight size={13} className="inline" />
            </Link>
          </p>

          <p className="mt-6 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-ink/65">
            Learn with purpose. Prepare with confidence.
          </p>
        </div>
      </section>

      {/* Illustration — right side */}
      <section className="relative hidden min-w-0 flex-col overflow-hidden border-l border-line bg-[#E8E1D3] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:self-start">

        <Link
          to="/"
          className="absolute left-8 top-7 z-10 font-mono text-sm font-semibold tracking-tight text-ink xl:left-10"
        >
          <span className="text-sage">P.</span> PrepareWise
        </Link>

        <img
          src={signUpImage}
          alt="A learning journey towards new opportunities"
          className="absolute inset-0 block h-full w-full object-cover object-center"
        />

        <div className="absolute left-8 right-8 top-20 z-10 xl:left-10 xl:right-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A45D45]">
            The journey begins
          </p>

          <h2 className="mt-2 max-w-md font-mono text-xl leading-snug text-ink xl:text-2xl">
            Build skills. Find your direction. Create your next opportunity.
          </h2>
        </div>

        <span className="absolute bottom-6 right-8 z-10 font-mono text-[11px] text-ink/70 xl:right-10">
          PREPAREWISE — 03
        </span>
      </section>
    </main>
  );
}
