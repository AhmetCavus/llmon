# Design

## Context

- **Preview.** `PlanBuilderDialog` keeps the preview in state and renders each draft read-only with `SessionDetail`. "Add to week" sends `preview.sessions` to `POST /plans/apply`. `apply` in `plans.service.ts` validates every session again (`planDraftSchema`, week, 09:00–21:00, no overlap, room), runs `fitSteps` and keeps the source. It already accepts 1 to 7 sessions, so a subset sent from the browser needs no server change.
- **Revision.** `revise(feedback)` sends the wording on screen as `revision.sessions`. The server keeps the budget, so the revised preview always has the full session count. `generatePlan` pairs the on-screen wording with the slots by index.
- **Week.** `SessionDialog` shows a planned session's wording read-only. It changes only the day, start, minutes, priority and completion through `PUT /sessions/:id` (`sessionUpdateSchema`). `sessions.service.update` refits the steps when the minutes change. The repository's `update` already takes any `Partial<SessionFields>`.
- **Limits.** `PLAN_LIMITS` already holds every limit an edit needs: `title`, `outcome`, `minSteps`/`maxSteps`, `stepText`, `deliverable`, `doneWhen`, `minStepMinutes`.

## Goals / Non-Goals

**Goals:**

- Remove and reword proposed sessions before they are added, and reword any session of the current week afterwards.
- Use one set of rules for a hand-edited session, in the browser and on the server.
- Keep the model out of hand edits, and keep the plan rules (budget, placement, revision) intact.

**Non-Goals:**

- Changing a preview session's day, start or length (the week's dialog already does this, with conflict messages).
- Adding sessions to a preview.
- Assistant services for editing sessions.
- Editing sessions of past weeks.
- Tracking which sessions were edited.

## Decisions

### 1. One check for a hand-edited session

`shared/src/plans.ts` gets `sessionWordingSchema`, built from the existing `title`, `outcome` and `sessionDetail` pieces: steps are none or 3–5, with text lengths, deliverable and done-when limits. Both the preview editor and the session dialog validate with it, and so does the server, through `sessionUpdateSchema`. Field errors use the existing zod codes (`required`, `too_long`, `too_few`, `too_many`) and the existing error copy where it exists.

It does not run `checkPlanSession` (vague titles, outcome words, missing deliverable). Those checks exist to steer the model. A learner who writes "Practise" as a title has made a choice.

_Alternative:_ apply the model's quality checks to hand edits as well. Rejected: it would block the learner on rules written for a model.

### 2. Steps always add up, through `fitSteps`

The editor shows each step's minutes and the running total against the session's minutes, with a hint when they differ. Saving does not block on the sum: the server runs `fitSteps(steps, minutes)` on edited steps, as `apply` and `update` already do. The browser runs the same function to show the result before saving, so what is saved is what was previewed.

_Alternative:_ refuse a save unless the minutes add up exactly. Rejected: it is fiddly and gains nothing, because `fitSteps` keeps the proportions.

### 3. The session update accepts the wording, optionally

`sessionUpdateSchema` gets an optional `wording` (`sessionWordingSchema`). Without it, an update behaves as today, so the Education Plan's "mark complete" call (`EducationPage`) is unchanged. With it, `update` saves the title, outcome, deliverable and done-when check, and steps fitted to the new minutes. Without new steps, a change of minutes refits the current ones as before. The source is never changed. The current-week rule (`assertInWeek` on the session's date) applies to the whole update, wording included.

### 4. The preview keeps removed sessions, hidden

The builder keeps an edit state next to the preview: `drafts` (the possibly edited copy of each session) and `removed` (a set of indexes). A removed session stays in `drafts` and is only hidden, with an "Undo" line in its place. This keeps the indexes stable:

- "Add to week" sends the drafts that are not removed, after `fitSteps`. It is disabled while none is left or an edit is invalid.
- A revision sends every draft, including the removed ones, as the wording on screen, so the slots pair up as today.

The revision is asked for in `revise()`. Both the builder's own form and the assistant's `revise_plan` call it, so both get the confirmation `confirmAction(text.reviseRestores(count))` when sessions were removed. Declining changes nothing. After a revision, the edit state starts again from the new preview, as `choices` does today. A failed revision keeps the drafts and the removed set.

Edits are made in place: "Edit" turns the card into `SessionWordingFields`, with "Done" and "Cancel". Only one card is edited at a time.

_Alternative:_ delete removed drafts from the array. Rejected: revisions pair wording with slots by index, and a removed session would shift every later one.

### 5. One wording editor for the preview and the dialog

`web/src/components/plan/SessionWordingFields.tsx` edits the title, outcome, priority (preview only, since the dialog already has a priority field), steps, deliverable and done-when check. Steps are a list of text and minutes rows with Add, Remove, Move up and Move down buttons (buttons rather than drag and drop, so they work with a keyboard), at most 5 rows. The minutes field uses a step of 5.

In `SessionDialog` the wording is read-only by default, as today. An "Edit details" button opens the fields in place, so marking a session complete stays a one-click task. A session added by hand shows "Add steps" when it has none.

### 6. Labels and the edit button

The week list's "View" text chip becomes an icon button: a new `edit` (pencil) glyph in `Icon.tsx`, with `aria-label` and `title` "Edit: <session title>" (`copy.plan.edit`). A fixed square button cannot push into `.edu-time`, which fixes the German "Ansehen" overlapping the date. The row's grid keeps the time column from shrinking below its content. The preview cards get "Edit", "Remove" and "Undo". New copy goes into both locales: the step editor, the "none left" message and the restore confirmation.

## Risks / Trade-offs

- [The learner edits a session, then revises, and the model rewrites their edit] → the revision sends the edited wording as the wording on screen, and feedback steers what changes. This is the same trade-off as today's revision.
- [A hand-edited title is vague and Progress or the assistant show it] → accepted: it is the learner's text. The assistant already treats session titles as learner data.
- [`fitSteps` drops steps when there are more steps than 5-minute slots, e.g. 5 steps in 20 minutes] → the editor shows the fitted result before saving, and the dialog's minimum duration is 5.
- [An update without `wording` from an older client] → it behaves exactly as today.

## Migration Plan

No data migration: the session fields already exist. Deploy the server and the web together; an older web keeps working against the new server, because `wording` is optional.

## Open Questions

None.
