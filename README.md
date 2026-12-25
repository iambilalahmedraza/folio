# Folio

A lightweight collaborative document workspace: write rich-text documents, import files, and share them with view or edit access.

**Live URL:** https://folio-navy-two.vercel.app

![Workspace](screenshots/01-dashboard.png)

## Features

- Create, rename, edit, star, search, sort and delete documents
- Headings, bold, italic, underline, strikethrough, lists, quotes, code blocks and links
- Autosave with retry, and a warning when someone else saved first
- Import `.txt`, `.md` and `.docx` files up to 2 MB as new documents (images are not imported)
- Share as viewer or editor, change permissions, and revoke access
- Print or save as PDF through the browser

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Tiptap, Supabase Postgres, Zod and Vitest.

## Run locally

You need Node.js 22 or newer, and either Docker or a free Supabase project.

```bash
npm install
```

**Option A: local database with Docker, no account needed**

```bash
npx supabase@3.8.0 start          # applies the migration and seed data
npx supabase@3.8.0 status -o env  # prints API_URL and SERVICE_ROLE_KEY
```

**Option B: hosted Supabase project**

In the Supabase SQL editor, run `supabase/migrations/001_initial_schema.sql`, then `supabase/seed.sql`. The seed is safe to run again and won't overwrite edits.

**Then**, copy `.env.example` to `.env.local`, fill in both values, and start the app:

```bash
npm run dev
```

Open http://localhost:3000.

## Demo accounts

There are no passwords. The app opens as Bilal, and the switcher is at the bottom of the sidebar.

| Name | Email |
|---|---|
| Bilal Ahmed | bilal@example.com |
| Sarah Chen | sarah@example.com |
| Alex Morgan | alex@example.com |

## Try sharing

1. As Bilal, create a document and choose **Share**.
2. Add Sarah as an editor and Alex as a viewer.
3. Switch to Sarah. The document is under **Shared with me**, and she can edit it.
4. Switch to Alex. The same document is view only.
5. Switch back to Bilal and remove Alex. Alex can no longer open it, even by direct link.

To use two accounts at once, open the second in a private window.

## Checks

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

The tests need no database or environment variables.

## Deploy to Vercel

1. Set up a hosted Supabase project (option B above).
2. Import this repository in Vercel, or run `vercel`.
3. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as environment variables.
4. Deploy, or redeploy if you added the variables afterwards.

## Known limitations

- **Sign-in is simulated.** Anyone with the URL can act as any demo account, so don't store private data.
- **No real-time editing.** If two people edit at once, the second to save chooses which version to keep.
- **Browser Back during a failed save or conflict discards those changes.** The in-app back button asks first.
- **Tables in imported files become plain paragraphs.**
- **Very large documents may exceed Vercel's 4.5 MB request limit when saving.**
- Free Supabase projects pause after a period of inactivity and must be resumed from the dashboard.

See [ARCHITECTURE.md](ARCHITECTURE.md) for design decisions and [AI_WORKFLOW.md](AI_WORKFLOW.md) for how AI was used.
