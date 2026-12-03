import { FormEvent, useEffect, useState } from "react";
import {
  createUser,
  listUsers,
  updateUser,
  type AuthUser,
  type UserRole,
} from "../api/auth";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { useAuth } from "../auth/AuthContext";

export function AdminUsers() {
  const { user: me } = useAuth();
  const [items, setItems] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("user");
  const [creating, setCreating] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await listUsers();
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setMessage(null);
    setError(null);
    try {
      await createUser({
        email: email.trim(),
        password,
        full_name: fullName.trim(),
        role,
      });
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("user");
      setMessage("User created");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(u: AuthUser) {
    setError(null);
    setMessage(null);
    try {
      await updateUser(u.id, { is_active: !u.is_active });
      setMessage(`Updated ${u.email}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function setUserRole(u: AuthUser, next: UserRole) {
    setError(null);
    setMessage(null);
    try {
      await updateUser(u.id, { role: next });
      setMessage(`Role updated for ${u.email}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--accent-dark)]">
          Admin
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Users</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-mute)]">
          Create accounts, assign Admin/User roles, and activate or disable access. This is not the
          email-checking product — use “Open product workspace” for verify/bulk tools.
        </p>
      </header>

      <section className="border border-[var(--line)] bg-[var(--bg-elevated)] p-6">
        <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--ink-mute)]">
          Create user
        </h2>
        <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={onCreate}>
          <input
            className="border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <input
            className="border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            placeholder="Password (min 8)"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
          <select
            className="border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="btn-accent md:col-span-2 justify-center" disabled={creating}>
            {creating ? "Creating…" : "Create user"}
          </button>
        </form>
      </section>

      {error ? <p className="text-sm text-[var(--bad)]">{error}</p> : null}
      {message ? <p className="text-sm text-[var(--ok)]">{message}</p> : null}

      <section className="border border-[var(--line)] bg-[var(--bg-elevated)]">
        <div className="border-b border-[var(--line)] px-6 py-4">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--ink-mute)]">
            All users
          </h2>
        </div>
        {loading ? (
          <div className="p-8">
            <LoadingSpinner label="Loading users…" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[var(--line)] text-xs uppercase tracking-wide text-[var(--ink-mute)]">
                <tr>
                  <th className="px-6 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u.id} className="border-b border-[var(--line)] last:border-0">
                    <td className="px-6 py-3 font-medium">{u.full_name}</td>
                    <td className="px-4 py-3 text-[var(--ink-soft)]">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        className="border border-[var(--line)] bg-[var(--bg)] px-2 py-1 text-xs"
                        value={u.role}
                        disabled={u.id === me?.id}
                        onChange={(e) => void setUserRole(u, e.target.value as UserRole)}
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span className={u.is_active ? "text-[var(--ok)]" : "text-[var(--bad)]"}>
                        {u.is_active ? "active" : "disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="text-xs font-semibold underline disabled:opacity-40"
                        disabled={u.id === me?.id}
                        onClick={() => void toggleActive(u)}
                      >
                        {u.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
