## 1. Shared rules

- [ ] 1.1 In `shared/src/plans.ts`, add `sessionWordingSchema` (title, outcome, steps none or 3–5, deliverable, done-when; existing limits and error codes). Add an optional `wording` to `sessionUpdateSchema`. Export the types.
- [ ] 1.2 Tests in `shared/tests`:
  - the wording schema's limits (empty title, 1–2 steps, 6 steps, step text too long);
  - an update without `wording` parses as before;
  - `fitSteps` on hand-edited minutes (30/30/30 into 60 keeps the proportions).

## 2. Server

- [ ] 2.1 In `server/src/sessions/sessions.service.ts`, `update` saves the title, outcome, deliverable and done-when check from `wording`, plus steps fitted to the new minutes. Without `wording`, the current behaviour stays, including refitting on a change of minutes. The source never changes, and the current-week rule applies.
- [ ] 2.2 In `server/tests/api.integration.ts`:
  - reword a planned session (title, a step removed): the source is kept and the steps add up;
  - add steps to a hand-made session;
  - refuse 2 steps with `invalid_input`;
  - refuse another account's session as not found;
  - an update without `wording` leaves the wording untouched;
  - apply a preview subset with one edited session (the saved title and fitted steps).

## 3. Web

- [ ] 3.1 Add `web/src/components/plan/SessionWordingFields.tsx`:
  - title, outcome, optional priority, deliverable, done-when;
  - step rows (text and minutes, Add, Remove, Move up and Move down, at most 5);
  - the step minutes against the session's minutes, with the fitted result shown;
  - field errors from `sessionWordingSchema`.
- [ ] 3.2 In `PlanBuilderDialog`:
  - `drafts` and `removed` edit state, reset with each new preview and kept when a revision fails;
  - "Edit" (one card at a time, Done and Cancel), "Remove" with an "Undo" line, and a "none left" message;
  - "Add to week" sends the kept, fitted drafts and is disabled when none is left or an edit is invalid;
  - `revise()` sends every draft and asks before restoring removed sessions; this covers the form and the assistant's `revise_plan`.
- [ ] 3.3 In `SessionDialog`, "Edit details" opens `SessionWordingFields` for a session in the current week ("Add steps" for a hand-made session without steps), and saving sends `wording` only when the wording changed. In `SessionRows`, the "View" chip becomes an icon button (new `edit` glyph, `aria-label` and `title` "Edit: <title>"), and the time column no longer shrinks under it (check German at phone width).
- [ ] 3.4 Copy in `shared/src/locales/en.ts` and `de.ts` (equal keys): the edit, remove and undo labels, the step editor, "no session left", the restore confirmation (`reviseRestores(count)`), "Edit details" and "Add steps". Add CSS for the step rows and the edited card in `web/src/styles/app.css`, using role tokens only.

## 4. Docs and verification

- [ ] 4.1 Update `AGENTS.md` (the plan rules: a preview can be edited and reduced by hand, hand edits skip the model's checks, and steps are refitted) and the Education Plan row of `README.md`. Run Prettier.
- [ ] 4.2 Browser pass against a throwaway `llmon_test_ui_*` database with the stub model:
  - preview: edit, remove, undo, none left, add a subset, revise after a removal (decline, then accept);
  - week: reword a planned session, add steps to a manual one, too few steps refused, mark complete unchanged;
  - EN and DE, light and dark, phone width.
- [ ] 4.3 Run `npm run check`, `npm test`, `npm run build`, `npm run test:database` and `npm run verify:infrastructure`. Report the assistant integration test if it still fails (`model_unavailable`, before this change).
