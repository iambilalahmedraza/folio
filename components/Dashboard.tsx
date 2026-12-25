"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { MAX_UPLOAD_BYTES } from "@/lib/limits";
import type { DocumentSummary, User } from "@/lib/types";

export function Dashboard({ user, documents }: { user: User; documents: DocumentSummary[] }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  // The browser's Back button can restore a cached list, so ask for a fresh one.
  useEffect(() => router.refresh(), [router]);

  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy("");
    }
  }

  const create = () =>
    run("Creating…", async () => {
      const { id } = await api<{ id: string }>("/api/documents", "POST");
      router.push(`/docs/${id}`);
    });

  const upload = (file: File) =>
    run(`Importing ${file.name}…`, async () => {
      if (file.size > MAX_UPLOAD_BYTES) throw new Error("Files must be 2 MB or smaller.");
      const form = new FormData();
      form.append("file", file);
      const { id } = await api<{ id: string }>("/api/documents/import", "POST", form);
      router.push(`/docs/${id}`);
    });

  const remove = (doc: DocumentSummary) => {
    if (!confirm(`Delete "${doc.title}" for everyone? This can't be undone.`)) return;
    run("Deleting…", async () => {
      await api(`/api/documents/${doc.id}`, "DELETE");
      router.refresh();
    });
  };

  const signOut = () =>
    run("Signing out…", async () => {
      await api("/api/session", "DELETE");
      router.push("/login");
      router.refresh();
    });

  const owned = documents.filter((doc) => doc.role === "owner");
  const shared = documents.filter((doc) => doc.role !== "owner");

  return (
    <>
      <header className="topbar">
        <strong className="brand">Collab Docs</strong>
        <span className="spacer" />
        <span className="muted">{user.name}</span>
        <button onClick={signOut} disabled={!!busy}>Switch user</button>
      </header>
      <main className="dashboard">
        <div className="actions">
          <button className="primary" onClick={create} disabled={!!busy}>New document</button>
          <button onClick={() => fileInput.current?.click()} disabled={!!busy}>Import file</button>
          <span className="muted">.txt, .md or .docx, up to 2 MB. Images are not imported.</span>
          <input
            ref={fileInput}
            type="file"
            accept=".txt,.md,.docx"
            aria-label="Import file"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = ""; // allow choosing the same file again
              if (file) upload(file);
            }}
          />
        </div>
        <p role="status" className="muted">{busy}</p>
        {error && <p className="error" role="alert">{error}</p>}

        <Section title="My documents" empty="Nothing here yet. Create a document or import a file.">
          {owned.map((doc) => (
            <Row key={doc.id} doc={doc}>
              <span className="badge">{doc.shareCount ? `Shared with ${doc.shareCount}` : "Private"}</span>
              <button className="danger" onClick={() => remove(doc)} disabled={!!busy} aria-label={`Delete ${doc.title}`}>
                Delete
              </button>
            </Row>
          ))}
        </Section>
        <Section title="Shared with me" empty="Documents other people share with you appear here.">
          {shared.map((doc) => (
            <Row key={doc.id} doc={doc}>
              <span className="muted">Owned by {doc.ownerName}</span>
              <span className="badge shared">{doc.role === "editor" ? "Can edit" : "View only"}</span>
            </Row>
          ))}
        </Section>
      </main>
    </>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {children.length ? <ul className="doclist">{children}</ul> : <p className="empty">{empty}</p>}
    </section>
  );
}

function Row({ doc, children }: { doc: DocumentSummary; children: React.ReactNode }) {
  return (
    <li>
      <Link href={`/docs/${doc.id}`} prefetch={false}>
        <strong>{doc.title}</strong>
        <time className="muted" dateTime={doc.updatedAt} suppressHydrationWarning>
          Updated {new Date(doc.updatedAt).toLocaleString()}
        </time>
      </Link>
      {children}
    </li>
  );
}
