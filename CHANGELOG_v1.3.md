# FitFlow v1.3 — Weekly planning UX repair

- Removed the weekly food calendar on/off checkbox and its localStorage preference.
- Added clear empty state with a single button to start optional weekly planning.
- Added editable draft state, explicit save, cancel, and persisted read-only summary for meals.
- Added matching empty/edit/save/summary behavior for workout calendar.
- Display saved meal portions and coach's recipe/Instagram links by day.
- Retained coach-approved options and maximum weekly occurrences.
- Added atomic server-side replace RPCs for both weekly calendars in migration 0005.
- Scoped saved selections by student, published program, and Saturday week start.
- No change to the coach's published plan from student calendar choices.
- Added tests for empty state, draft, save, navigation, and cancel.
- Browser testing in standalone demo and Next.js build status documented separately.
