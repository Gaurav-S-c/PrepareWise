
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import forgotPasswordImage from "../../assets/forgotPassword.png";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(
    () =>
      typeof window !== "undefined" &&
      window.location.hash.includes("type=recovery")
  );

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
        setMessage("");
        setError("");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleSendResetLink(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/forgot-password`,
        }
      );

      if (error) throw error;

      setMessage(
        "If an account exists for this email, a password reset link has been sent. Please check your inbox."
      );
    } catch (err) {
      setError(err.message || "Unable to send the reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdatePassword(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) throw error;

      setMessage("Your password has been updated successfully.");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1500);
    } catch (err) {
      setError(err.message || "Unable to update your password. Please try again.");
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
          src={forgotPasswordImage}
          alt="Illustration representing a fresh start"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="absolute left-10 right-10 top-24 z-10 max-w-sm">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sage">
            A fresh start
          </p>
          <h2 className="mt-3 font-mono text-2xl leading-snug text-ink">
            Every new beginning starts with a single step.
          </h2>
        </div>

        <span className="absolute bottom-10 right-10 font-mono text-[11px] text-ink/65">
          PREPAREWISE — 02
        </span>
      </section>

      {/* Recovery form */}
      <section className="flex min-h-screen min-w-0 items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
        <div className="w-full min-w-0 max-w-md">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-2 lg:hidden">
            <Link to="/" className="font-mono text-sm font-semibold tracking-tight">
              <span className="text-sage">P.</span> PrepareWise
            </Link>
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink/65">
              Account / 02
            </span>
          </div>

          <Link
            to="/login"
            className="mb-10 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink/70 transition hover:text-sage"
          >
            <ArrowLeft size={13} />
            Back to sign in
          </Link>

          <div className="mb-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-sage">
              {recoveryMode ? "Create a new password" : "Account recovery"}
            </p>

            <h1 className="mt-4 font-mono text-3xl tracking-tight sm:text-4xl">
              {recoveryMode ? (
                <>
                  Start fresh.
                </>
              ) : (
                <>
                  Forgot your
                  <br />
                  password?
                </>
              )}
            </h1>

            <p className="mt-4 max-w-sm text-sm leading-7 text-ink/75">
              {recoveryMode
                ? "Choose a new password for your PrepareWise account."
                : "It happens. Enter your account email and we'll send you a link to reset your password."}
            </p>
          </div>

          <form
            onSubmit={recoveryMode ? handleUpdatePassword : handleSendResetLink}
            className="space-y-6"
          >
            {!recoveryMode ? (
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
            ) : (
              <>
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block font-mono text-[11px] uppercase tracking-widest text-ink/70"
                  >
                    New password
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
                    className="w-full border border-line bg-white/60 px-4 py-3.5 text-base text-ink outline-none transition placeholder:text-ink/55 focus:border-sage focus:ring-1 focus:ring-sage/30"
                  />
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block font-mono text-[11px] uppercase tracking-widest text-ink/70"
                  >
                    Confirm new password
                  </label>

                  <input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Enter your password again"
                    className="w-full border border-line bg-white/60 px-4 py-3.5 text-base text-ink outline-none transition placeholder:text-ink/55 focus:border-sage focus:ring-1 focus:ring-sage/30"
                  />
                </div>
              </>
            )}

            {error && (
              <p
                role="alert"
                className="border border-rose/30 bg-rose/10 px-4 py-3 text-sm text-rose"
              >
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="border border-sage/30 bg-sage/10 px-4 py-3 text-sm leading-6 text-sage"
              >
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="group flex w-full items-center justify-between bg-sage px-5 py-4 font-mono text-sm text-white transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {loading
                  ? "Please wait..."
                  : recoveryMode
                    ? "Update password"
                    : "Send reset link"}
              </span>
              <ArrowRight
                size={16}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-ink/75">
            Remembered your password?{" "}
            <Link to="/login" className="font-medium text-sage hover:text-teal">
              Sign in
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
