# Claude Code — FitFlow: seed the two real monthly programs and libraries

You are working inside the user's existing **FitFlow** Next.js / TypeScript / Supabase repository. The user wants the TWO monthly plans captured in the attached source screenshots to appear under ONE demo student in the existing coach's account, and the exercises/food options to be available in the coach's libraries. This is an implementation request, not a planning exercise.

## Attached data

- `fitflow-programs-seed.json`: extracted structured data, source pointers, verification flags, 2 program dates, 3 workout days per program, all legible exercises, identifiable meal alternatives.
- `WORKOUTS_REVIEW_FA.md`: readable exercise/day review tables.
- `source-screenshots/IMG_1666.png` and `IMG_1667.png`: first monthly program (2-page PDF screenshots).
- `source-screenshots/IMG_1668.png` and `IMG_1669.png`: second monthly program (2-page PDF screenshots).

**Source of truth:** the original screenshots, or the actual original PDFs if the user has them locally in their Downloads folder and authorizes accessing them. The JSON is a best-effort extraction and may have transcription uncertainty. Do **not** treat text marked `review_required: true` as an exact verified food prescription. The screenshots show the food page too small to certify portions; do not hallucinate quantities or substitute conventional/typical amounts. If you can retrieve the original PDFs in the project or user-provided directory, use them to complete exact meal transcription; show any remaining uncertainty in the coach editor. Do not access unrelated personal files.

## Deliverable 1 — Seed library entries (idempotently)

1. Inspect the existing codebase, schema, coach/student auth model, food catalog, exercise catalog, recipe/media fields, migrations, and relevant RLS policies **before changing anything**.
2. Map the seed JSON onto EXISTING canonical tables and adapt the importer instead of overwriting the schema.
3. Normalize and upsert distinct exercises in the workout library using stable canonical keys (prefer known English exercise name + equipment/variant; normalize case). Preserve bilingual labels and source notes. Do NOT create duplicate exercises already present. Maintain per-day prescription notes and sets/reps as *program* attributes, not library defaults.
4. Normalize distinct meal alternatives into the food library, but only mark an item as published/approved if the label, constituents, and portions are verified from the source. Keep coach-specific quantities and restrictions at the specific program/meal-option level; never change shared library recipes when editing one student's program. Preserve the original source text on review-pending items. Do not invent calories, macros, recipes, videos, photos, or Instagram URLs.
5. If the schema supports a personal coach library, link coach-created items to this coach; otherwise use the existing shared library model while retaining provenance.

## Deliverable 2 — Two separate program records for ONE student

1. Resolve **the same existing coach account/email used for logging into the Coach App** from the authenticated application user and current project data. Do not invent, hardcode, or change the coach's email; do not create a second coach. If ambiguous (multiple possible coach accounts), provide a safe selection UI or ask the user to identify the intended signed-in coach account locally.
2. Create/find ONE clearly labeled **demo student** owned by this coach (e.g. `شاگرد آزمایشی — دو برنامه واقعی`). Avoid overwriting any real student or linking to a real student's profile without the user's explicit selection. If your schema requires an auth user to create a student, use a supported invitation/admin creation flow with explicit permission; NEVER insert directly into `auth.users` or reuse the coach email for student authentication.
3. Add exactly TWO distinct program records under that single demo student with stable external keys (`fitflow-example-month-1` and `fitflow-example-month-2`) and source document dates `1405/07/26`, `1405/08/24` (Jalali). These are DOCUMENT DATES; do not assume they are period start/end dates. Month 1 should appear as historical/previous; Month 2 as the current plan only after its food options are reviewed/approved. If unsafe to publish, seed both as DRAFT/PREVIEW with visible `Needs review` statuses and provide an easy publish action; don't mislabel unverified food portions as coach-approved for real use.
4. Each program contains independent Food and Workout sections, including workout warmups, ordered exercise rows, sets/reps/hold seconds, per-side markers, exercise instructions and coach notes, and meal sections with all transcribed alternatives + notes.
5. Preserve old program versions and make sure program 2 does not overwrite program 1. No duplicate programs or library entries on repeated imports.
6. The coach Student Detail view should show both programs in a visible history/timeline and allow opening each. The Student App demo/preview should show the correct currently selected program; the optional weekly planners must read published program options and should not change underlying prescriptions.
7. If you seed historical body-weight examples from the source headers, clearly label them as **source/demo** data, never silently copy private details to a real student's medical profile or override current records.

## Deliverable 3 — Safe implementation and verification

- Prefer a local development-only seed script or a restricted admin-only seed action, with `--dry-run` by default and an explicit confirmation before applying DB writes. Protect against accidental production use. Use app conventions (server-side Supabase auth, RLS, service role only on server, no secrets in source). No uncontrolled public seed endpoint.
- Before applying to the remote Supabase DB, print a dry-run summary: coach, demo student creation/reuse, exercise library inserts vs matches, food inserts vs matches, two programs, unresolved nutrition fields, and affected tables. Request explicit approval to write.
- On approval, run only migration changes needed for the importer and seed. Never reset the database or mutate unrelated records.
- Validate RLS: the existing coach can see both programs; an unrelated coach/student cannot; the intended student account can view only its published program.
- Verify idempotence: running the importer again creates no new duplicates.
- Verify day counts: 3 workout days for month 1 and 3 for month 2, with 24 and 21 exercise rows respectively (including cardio/compound items). See seed JSON for individual rows; check the screenshot for ambiguities.
- Verify food sections/options and show the count of verified vs needs-review entries. Verify Persian RTL rendering and mobile coach/student layouts.
- Run typecheck, lint/tests, and build available in this repo; report exactly what ran and what failed. Preserve all FitFlow v2 visual design and existing coach/student flows. Do NOT commit or push.

## Acceptance criteria

Within the existing coach account: a demo student is visible; their profile shows a history of month 1 and month 2; both contain the extracted nutrition and workout structure; clicking an exercise or food can navigate to its library entry; changing portions/sets/reps in a program does not modify the shared library; the student preview correctly shows the published version. Missing fields have an explicit review status instead of fabricated quantities.

## Output to user

Report the exact files changed, how many catalog entries added/reused, both program IDs and status, which coach user was linked (mask email in logs if possible), unresolved source fields, migrations, verification results, and the commands/pages to open to inspect both programs.
