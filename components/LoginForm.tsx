"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { User } from "@/lib/types";

export function LoginForm({ users }: { users: User[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn(userId: string) {
    setBusy(true);
    setError("");
    try {
      await api("/api/session", "POST", { userId });
      router.push("/");
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <h1>Collab Docs</h1>
      <p className="muted">
        Demo sign-in: pick an account, no password needed. To try sharing, open a second account in a private window.
      </p>
      {users.map((user) => (
        <button key={user.id} className="account" disabled={busy} onClick={() => signIn(user.id)}>
          <strong>{user.name}</strong>
          <span className="muted">{user.email}</span>
        </button>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}
