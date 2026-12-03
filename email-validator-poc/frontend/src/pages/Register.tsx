import { FormEvent, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { useAuth } from "../auth/AuthContext";

export function Register() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await register(email.trim(), password, fullName.trim());
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4">
      <div className="w-full max-w-md border border-[var(--line)] bg-[var(--bg-elevated)] p-8 shadow-[var(--shadow)]">
        <div className="mb-8 flex items-center gap-3">
          <Logo className="h-10 w-10" />
          <div>
            <p className="font-display text-xl font-bold">Vali-Mail</p>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--ink-mute)]">
              Create user account
            </p>
          </div>
        </div>

        <form className="space-y-4" onSubmit={onSubmit}>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-mute)]">
              Full name
            </span>
            <input
              className="w-full border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={1}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-mute)]">
              Email
            </span>
            <input
              className="w-full border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-mute)]">
              Password (min 8)
            </span>
            <input
              className="w-full border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </label>

          {error ? <p className="text-sm text-[var(--bad)]">{error}</p> : null}

          <button type="submit" className="btn-accent w-full justify-center" disabled={submitting}>
            {submitting ? "Creating…" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-sm text-[var(--ink-mute)]">
          Already registered?{" "}
          <Link className="font-semibold text-[var(--accent-dark)] hover:underline" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
