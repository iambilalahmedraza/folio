"use client";

import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Collaborator, ShareRole } from "@/lib/types";

export function ShareDialog({ documentId, onClose }: { documentId: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [people, setPeople] = useState<Collaborator[]>();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = `/api/documents/${documentId}/shares`;

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    api<Collaborator[]>(path).then(setPeople, (e) => setError(errorMessage(e)));
  }, [path]);

  async function update(method: "POST" | "DELETE", body: unknown): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      setPeople(await api<Collaborator[]>(path, method, body));
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="share-title">
      <h2 id="share-title">Share document</h2>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (await update("POST", { email, role })) setEmail("");
        }}
      >
        <input
          type="email"
          required
          autoFocus
          aria-label="Email address"
          placeholder="ben@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <select aria-label="Access level" value={role} onChange={(event) => setRole(event.target.value as ShareRole)}>
          <option value="editor">Can edit</option>
          <option value="viewer">View only</option>
        </select>
        <button className="primary" disabled={busy}>Share</button>
      </form>
      <p className="muted">Demo accounts: ava@example.com, ben@example.com, chloe@example.com</p>
      {error && <p className="error" role="alert">{error}</p>}

      <h3>People with access</h3>
      {people?.length === 0 && <p className="muted">Only you.</p>}
      <ul className="people">
        {people?.map((person) => (
          <li key={person.id}>
            <span>
              <strong>{person.name}</strong>
              <span className="muted">{person.email}</span>
            </span>
            <select
              aria-label={`Access for ${person.name}`}
              value={person.role}
              disabled={busy}
              onChange={(event) => update("POST", { email: person.email, role: event.target.value })}
            >
              <option value="editor">Can edit</option>
              <option value="viewer">View only</option>
            </select>
            <button
              className="danger"
              disabled={busy}
              aria-label={`Remove ${person.name}`}
              onClick={() => update("DELETE", { userId: person.id })}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="dialog-footer">
        <button onClick={() => dialog.current?.close()}>Done</button>
      </div>
    </dialog>
  );
}
