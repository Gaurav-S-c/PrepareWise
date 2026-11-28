
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import signInImage from "../../assets/signIn.png";

export default function Login() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      const destination = location.state?.from?.pathname || "/dashboard";
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen w-full min-w-0 bg-paper text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">

      {/* Illustration panel */}
      <section className="relative hidden min-w-0 overflow-hidden border-r border-line bg-[#E8E1D3] lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Link
          to="/"
          className="absolute left-10 top-9 z-10 font-mono text-sm font-semibold tracking-tight text-ink"
        >
          <span className="text-sage">P.</span> PrepareWise
        </Link>

        <img
          src={signInImage}
          alt="A student progressing towards new opportunities"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="absolute left-10 right-10 top-24 z-10 max-w-sm">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sage">
            Your journey continues
          </p>
          <h2 className="mt-3 font-mono text-2xl leading-snug text-ink">
            Every step brings you closer to where you want to be.
          </h2>
        </div>

        <span className="absolute bottom-10 right-10 font-mono text-[11px] text-ink/65">
          PREPAREWISE — 01
        </span>
      </section>

      {/* Sign in panel */}
      <section className="flex min-h-screen min-w-0 items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
        <div className="w-full min-w-0 max-w-md">

          <div className="mb-10 flex items-center justify-between lg:hidden">
            <Link to="/" className="font-mono text-sm font-semibold tracking-tight">
              <span className="text-sage">P.</span> PrepareWise
            </Link>
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink/65">
              Account / 01
            </span>
          </div>

          <div className="mb-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sage">
              Welcome back
            </p>

            <h1 className="mt-4 font-mono text-3xl tracking-tight sm:text-4xl">
              Pick up where
              <br />
              you left off.
            </h1>

            <p className="mt-4 max-w-sm text-sm leading-7 text-ink/75">
              Sign in to continue learning, track your progress, and prepare
              for your next opportunity.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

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
                className="w-full border border-line bg-white/60 px-4 py-3.5 text-base text-ink outline-none transition placeholder:text-ink/55 focus:border-sage focus:ring-1 focus:ring-sage/30"
              />
            </div>

            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="password"
                  className="font-mono text-[11px] uppercase tracking-widest text-ink/70"
                >
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="font-mono text-[11px] text-teal transition hover:text-sage"
                >
                  Forgot password?
                </Link>
              </div>

              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="w-full border border-line bg-white/60 px-4 py-3.5 text-base text-ink outline-none transition placeholder:text-ink/55 focus:border-sage focus:ring-1 focus:ring-sage/30"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="border border-rose/30 bg-rose/10 px-4 py-3 text-sm text-rose"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-between bg-sage px-5 py-4 font-mono text-sm text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>{loading ? "Signing in..." : "Sign in to your account"}</span>
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <div className="my-8 border-t border-line" />

          <p className="text-center text-sm text-ink/75">
            Don't have an account?{" "}
            <Link
              to="/signup"
              className="font-medium text-sage transition hover:text-teal"
            >
              Create one <ArrowUpRight size={13} className="inline" />
            </Link>
          </p>

          <p className="mt-10 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-ink/55">
            Learn with purpose. Prepare with confidence.
          </p>
        </div>
      </section>
    </main>
  );
}
