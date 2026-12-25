# Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Dashboard and Tiptap editor]
    AS[useAutosave]
  end
  subgraph Next.js on Vercel
    RH[Route Handlers<br/>Zod validation]
    S[session.ts<br/>demo identity cookie]
    D[documents.ts<br/>every document query]
    P[permissions.ts<br/>role rules]
    I[import-utils.ts<br/>txt, md, docx]
  end
  DB[(Supabase Postgres<br/>RLS on, no policies)]
  UI --> AS --> RH
  UI --> RH
  RH --> S
  RH --> I
  RH --> D --> P
  D -->|service role, server only| DB
```

## Responsibilities

- **Browser:** rendering, editing, autosave, search and sorting. It only talks to `/api`, never to Supabase.
- **Route Handlers:** identify the demo user, validate input, return `{ data }` or `{ error: { message } }`. Responses are `no-store` because they depend on the selected account.
- **`lib/documents.ts`:** the only module that queries documents, shares and stars. Each function takes the acting user and authorizes them first.
- **Postgres:** relationships, unique shares, allowed permissions, title length and edit timestamps.

## Data model

| Table | Purpose |
|---|---|
| `users` | Three seeded demo accounts |
| `documents` | One owner, Tiptap JSON in `content`, preview text in `plain_text`, `revision` |
| `document_shares` | One `viewer` or `editor` permission per person per document |
| `document_stars` | Stars, per user |

Deleting a document deletes its shares and stars.

## Rich-text content

Content is stored as Tiptap JSON in JSONB, not HTML. The editor, importer and server share one extension list. Before saving, the server parses the JSON against that schema, rejecting unknown nodes and unsafe link schemes such as `javascript:`.

## Autosave

- Saves 800ms after typing stops, or at once on Ctrl/Cmd+S and in-app navigation.
- One request runs at a time. Edits made during a save go out in the next one.
- Each content save names the `revision` it was based on, and the update only applies if that is still current. Otherwise the API returns 409 and the user picks a version.
- A failed save keeps the changes in memory and offers a retry. Lost access stops saving and tells the user to copy their work.
- Renaming doesn't change the revision, so it can't conflict with someone who is writing. The latest rename wins.

## Authorization

| Action | Owner | Editor | Viewer |
|---|---|---|---|
| View, star | Yes | Yes | Yes |
| Edit content | Yes | Yes | No |
| Rename, share, delete | Yes | No | No |

The server uses the service role key, which bypasses row-level security, so the access rules live in application code. RLS is still enabled with no policies, which denies the public API roles. The cost is that a query written outside `documents.ts` would skip the checks.

A document you can't access returns 404, the same as one that doesn't exist, so ids can't be probed.

## File import

The server checks the size, extension and contents, then converts:

- `.txt` to paragraphs and line breaks
- `.md` through `marked`
- `.docx` through `mammoth`

Markdown and Word output is sanitized before it becomes editor JSON. The original file is not kept.

## Decisions and tradeoffs

- **Simulated sign-in:** reviewers can test sharing without registering. The cookie is HTTP-only and must match a seeded user, but anyone can choose any account. This is not authentication.
- **Conflict detection instead of real-time editing:** live editing needs a sync protocol and a persistent connection service. Revisions prevent silent overwrites for much less work, but two people can't type in the same document smoothly.
- **Client-side search and sorting:** fast for a demo-sized list. A large workspace would need server-side pagination.
- **Client-side document loading:** the editor always starts from the latest revision, at the cost of a short loading state.

## With another 2–4 hours

1. Add real authentication (Supabase Auth) and per-user RLS policies.
2. Put the browser journey in CI. It currently runs outside the repository.
3. Add version history, using the existing revision number.
4. Add server-side search and pagination.
