# FitFlow mascot exercise animations

Every exercise demonstration in the app is rendered by this folder. Nothing here runs in the app at
runtime; the app only reads the generated files.

| Path | What it is |
|---|---|
| `mascots/reference/*-sheet.png` | The approved character sheets (source of truth for the look). |
| `mascots/{female,male}-head.png` | Heads cut from the sheets by `extract-heads.mjs`. |
| `rig.mjs` | Skeleton, IK and the vector body/outfit/shoes in the sheet palette. |
| `props.mjs` | Equipment (barbells, dumbbells, benches, machines, cables, mats…). |
| `exercises/*.mjs` | One spec per exercise: key poses, equipment, review checklist, status. |
| `build.mjs` | Renders frames and writes GIF, animated WebP, posters, manifest and inventory. |
| `aliases-sql.mjs` | Prints the SQL that links existing DB rows to animations by exact name. |
| `INVENTORY.md` | Generated list of verified / awaiting-review / pending animations. |

Outputs: `public/exercise-animations/<id>/{female,male}.{gif,webp}` and `poster-{female,male}.webp`,
`data/exercise-animations.json` (runtime manifest), `data/exercise-animation-reviews.json` (checklists).

## Adding an animation for a new exercise

1. **Check the technique first.** Write down the start position, the movement, the range of motion and
   common mistakes from a reputable source (NSCA technique manual, ACE, ExRx). These go into the spec's
   `review(...)` block; don't animate a movement you can't describe this way.
2. **Pick a stable id** (kebab-case, e.g. `cable-lateral-raise`). It becomes the folder name and the DB
   `animation_key`, so never rename it once published.
3. **Write the spec** in the matching `exercises/*.mjs` file (see the format notes in `exercises/lib.mjs`):
   - `view: 'side'` for movements in the sagittal plane (squats, presses, rows); `'front'` for movements out
     to the sides (lateral raise, pulldown). Use `s1`/`s2`/`ts` foreshortening for limbs pointing at the viewer.
   - One loop = one full repetition: start → end → start (`rep(a,b)`), or `breathe(a,b)` for static holds.
   - `catalog: ['ex-0xx']` if it demonstrates a starter-library exercise; `aliases` for other exact English
     names coaches use (imported programs link by these).
   - `status: 'needs_review'`.
4. **Render and look at it:**
   ```
   node scripts/exercise-animations/build.mjs --only <id> --sheet /tmp/sheets
   ```
   Open `/tmp/sheets/<id>.png` (8 frames per character) and check joints, equipment, the floor contact and
   both characters. Fix and re-render until the movement reads correctly at card size.
5. **Run the checks:** `npm run test:animations` (files exist, loop, actually move, mapping coverage).
6. **If you added names/aliases**, regenerate the backfill SQL for a new migration:
   `node scripts/exercise-animations/aliases-sql.mjs` (existing rows get linked only where `animation_key` is null).
7. **Form review:** a qualified coach checks the animation against its checklist. Only then set
   `status: 'verified'` and fill `reviewedBy` / `reviewedOn`, and rebuild (`--manifest-only` is enough).

Coach requests for new animations land in the `exercise_animation_requests` table; work through them with
the steps above, then set the request's `status` to `done` and its `animation_key`.

## Changing the characters

Replace the sheets in `mascots/reference/`, re-run `extract-heads.mjs` (the crop boxes and chin lines are
tuned to the current sheets), adjust the palette in `rig.mjs` if the outfit changed, then rebuild everything:
`npm run animations:build`.
