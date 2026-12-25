# AI workflow

## Tools

Grok Build, an AI coding agent, wrote the code, tests and documentation in this repository. I set the product direction and approved the plan.

## Where AI sped things up

- Building a first working prototype, then rebuilding it on the agreed stack
- Writing the database schema, API, interface and tests
- Running a local Supabase stack and driving a real browser through the full user journey
- Reviewing the finished code for bugs, races and access problems

## Decisions I made

- The product scope, visual direction, stack, roles and features to leave out, set in a written brief
- Requiring a plan and my approval before the build
- Keeping `.docx` import, which my brief had left out and the AI recommended

## What was changed or rejected

- **The first prototype was replaced.** It used an embedded database and plain CSS. The rebuild uses Supabase, Tailwind and shadcn/ui.
- **Passing tests were not accepted as proof.** The API tests use a fake database, so the review ran the app against real Supabase Postgres.

## Bugs found in review and fixed

| Problem | Fix |
|---|---|
| The API stored `javascript:` links sent directly to it. The editor already refused to display them. | Rejected on save, with a test that failed before the fix |
| Null characters and very large revision numbers caused a server error | Rejected with a 400, with tests |

## Verification performed

- **Automated:** 22 Vitest tests, ESLint, TypeScript and the production build all passed.
- **Browser:** a scripted Chrome run against the production build and local Supabase passed all 19 steps. It covered formatting after refresh, slow and failed saves, conflicting edits, imports, sharing, revoked access, direct API attacks and mobile width.
- **First run:** 4 of the 19 steps failed. One was the null character bug above. Three were mistakes in the test script.
- **Not verified:** browsers other than Chrome, and screen readers. The hosted deployment at https://folio-navy-two.vercel.app was verified live for public access and seeded database reads.

The browser script was a review tool and is not in this repository.

## For Bilal to complete before submitting

- [ ] Confirm this note matches your experience, and edit anything that doesn't
- [ ] Add what you checked by hand
- [ ] Add any other AI tools you used
