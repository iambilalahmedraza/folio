# Submission: Folio

Folio is a lightweight collaborative document workspace, built for the Ajaia Full Stack Product Engineer assessment by Bilal Ahmed (iambilalahmedraza@gmail.com).

| Item | Location |
|---|---|
| Live app | https://folio-navy-two.vercel.app |
| Walkthrough video | _TODO: add here and in `WALKTHROUGH_VIDEO.txt`_ |
| Google Drive folder | _TODO_ |
| Source code | This folder, and https://github.com/iambilalahmedraza/folio (currently private) |

## Quick review

No sign-up or password is needed. The app opens as Bilal Ahmed. Switch to Sarah Chen or Alex Morgan at the bottom of the sidebar.

1. Create a document, format some text, and refresh.
2. Import `samples/sample.docx` or `samples/sample.md`.
3. Share a document with Sarah as an editor and Alex as a viewer, then switch accounts to compare.

## What works

- Creating, renaming, editing, reopening and deleting documents
- Rich text with autosave, retry and conflict handling
- `.txt`, `.md` and `.docx` import, up to 2 MB
- Owner, editor and viewer access, enforced on the server
- Stars, search, sorting, word count and mobile layout

## Incomplete or limited

- Sign-in is simulated, not secure.
- There is no real-time editing. Conflicting saves ask the user to choose a version.
- The browser journey test is not part of the repository.

The README has the full list of limitations.

## Next 2–4 hours

Real authentication with per-user database policies, browser tests in CI, version history, and server-side search.

## Included

- `src/`: application and tests
- `supabase/`: migration, seed data and local configuration
- `samples/`: files for trying import
- `screenshots/`: main screens
- `README.md`: setup and run instructions
- `ARCHITECTURE.md`: architecture note
- `AI_WORKFLOW.md`: AI workflow note
- `WALKTHROUGH_VIDEO.txt`: video link
- `SUBMISSION.md`: this file
