# Proposal

## Why

The model words the sessions of a plan, but the learner cannot change that wording. In the plan builder's preview, "Add to week" takes every proposed session as it is; the only way to change one is to ask the model for a revision. Once in the week, the session dialog changes the time, priority and completion, but not the title, outcome, steps, result or done-when check. The learner, not the model, decides what they learn, so they need to correct or drop a proposal by hand.

## What Changes

- **Preview:** each proposed session in the plan builder gets "Edit" and "Remove". "Edit" changes its title, outcome, priority, steps, deliverable and done-when check in place. "Remove" drops it from the preview. "Add to week" saves only the sessions left, and at least one has to remain. Nothing is saved before "Add to week", as today.
- **Revision after hand changes:** a revision from feedback sends the wording on screen, edits included. Removed sessions come back, because a revision keeps the budget and the session count. When sessions were removed, llmon asks before revising.
- **Week:** the session dialog edits the title, outcome, steps (add, remove, reorder, change text and minutes), deliverable and done-when check of any session in the current week, planned or added by hand. Saved steps add up to the session's duration.
- The week's "View" text button becomes an edit icon button (pencil) named "Edit" / "Bearbeiten" for screen readers and as a tooltip. This also fixes German, where "Ansehen" sat on top of the scheduled day and time.
- Hand edits never go to the model and are not held to the model's quality checks. They keep the plan's limits (lengths, 3–5 steps or none), and a session keeps its source (model or template).

Out of scope:

- changing a preview session's day, start or length (that stays in the week, where conflicts are explained);
- assistant actions for editing sessions;
- editing sessions of past weeks (their evidence stays editable as today).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `education-plan`:
  - the preview can be changed by hand before it is added;
  - a revision respects the edited wording and asks before restoring removed sessions;
  - the session dialog edits a session's wording and steps;
  - actionable sessions keep steps that add up after an edit.

## Impact

- `shared/src/plans.ts`: `sessionUpdateSchema` accepts the wording and detail fields; a shared check for a hand-edited session (`checkSessionEdit` or equivalent) is used by the web and the server.
- `server/src/sessions/sessions.service.ts`: `update` saves the wording and runs `fitSteps` on edited steps; there is no new route.
- `web/src/components/plan/PlanBuilderDialog.tsx`: edit and remove in the preview; a confirmation before a revision restores removed sessions.
- `web/src/components/plan/SessionDialog.tsx` and a new `SessionWordingFields` component, shared by the preview and the dialog; `SessionRows.tsx` labels.
- EN/DE copy in `shared/src/locales/`; tests in `shared/tests` and `server/tests/api.integration.ts`.
- No new data is stored, so no change to the legal texts. Plan prompts and `planEval` are unaffected.
