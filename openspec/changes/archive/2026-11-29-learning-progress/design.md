# Design

## Context

- **Sessions are current-week only.** `LlmonSession` records keep the learner's local `date`, `start`, `minutes`, `done` and `doneAt`. The sessions API (`server/src/sessions/`) serves and changes only the current week. `currentWeek(today)` checks the browser's `today` with `isPlausibleToday`, and `assertInWeek` rejects other dates.
- **The workspace loads only this week.** `LearningProvider` loads this week's sessions only, and `/progress` renders the generic `WorkspacePage` placeholder.
- **The design kit** (`renderProgress` in `docs/llmon-prototype.html`) defines the layout:
  - a Week / Month switch with previous / next;
  - three stats;
  - a completed-vs-planned bar chart;
  - "Time by skill" bars;
  - a session history of `<details>` rows, where a completed row holds an evidence textarea and "Save evidence".
- **Deleting a skill** already removes its sessions (`removeDependents` in `skills.service.ts`).

## Goals / Non-Goals

**Goals:**

- Read any past or current period without loosening the current-week rule for changes.
- Keep every figure in `shared` as pure, tested functions, so the view only renders.
- Store evidence on the session record itself, owned and deleted with it.

**Non-Goals:**

- Changing skill levels or statuses from evidence, or prompting the model with it.
- Exporting progress, or sending it to ellma (that's the handoffs change).
- Goal-level evidence outside sessions, or charts across more than a month.
- Dashboard changes. It keeps "scheduled this week".

## Decisions

### 1. A read-only `progress/` feature, not a wider sessions list

- **The route:** `GET /api/llmon/progress?unit=week|month&from=YYYY-MM-DD&today=YYYY-MM-DD`, layered as `progress.routes.ts` → `progress.controller.ts` → `progress.service.ts`.
- **What the service does:**
  - checks `today` with `isPlausibleToday`;
  - checks that `from` is a Monday (week) or the 1st (month);
  - checks that the period starts no later than the start of today's period;
  - reads `sessions.repository.listBetween(ownerId, from, to)`. A month has at most 31 days × 40 sessions a week, well under the existing 500 cap.
- **The answer:** `{ period: { unit, from, to }, sessions: Session[] }`.
- **Alternative:** relax `GET /sessions` to any week. Rejected, because the sessions feature's rules (`currentWeek`, `assertInWeek`) are about changing the week. A separate read keeps "past periods are read-only" obvious, and needs no repository of its own (the service calls the sessions repository, as other services already call each other's repositories).

### 2. Evidence as two fields on the session

- **The fields:** `evidenceNote: string` (≤ 1,000) and `evidenceLink: string` (`""` or an https URL ≤ `PLAN_LIMITS.url`, checked with `httpsUrl`). Both are on `SessionRecord`, `sessionSchema` and the repository mapping, with `""` as the default, so existing records need no migration.
- **The route:** `PUT /api/llmon/sessions/:id/evidence` with `{ note, link }`.
  - It uses `ownedRecord`/`repository.find`, so another account's session reads as not found.
  - It refuses with `409 not_complete` when `done` is false.
  - It writes only the two fields, so it works for a session of any week.
  - Sending both fields empty clears the evidence.
- **Reopening:** `sessions.service.update` leaves evidence alone, so reopening keeps it.
- **Why not one free-text field as in the prototype:** the spec names a repository link. A separate https-checked link can be opened safely in a new tab and checked like resource links. It is never fetched.
- **Alternative: a separate `LlmonEvidence` collection.** Rejected: it's one-to-one with a session and would have to join `OWNED_COLLECTIONS` and the skill cascade for no gain.

### 3. Figures in `shared/src/progress.ts`

Pure functions over `Session[]` and the learner's skills:

- `progressPeriod(unit, from)` → `{ from, to, days }`, plus `periodOf(unit, today)` and `shiftPeriod(unit, from, ±1)`;
- `progressSummary(sessions)` → `{ completedMinutes, plannedMinutes, completed, total, skillsPractised }`;
- `progressBuckets(period, sessions)`: per day for a week, or per Monday-to-Sunday week cut to the month for a month. Each bucket is `{ from, to, completed, planned }`;
- `timeBySkill(sessions)` → `[{ skillId, minutes, share }]`, ordered by minutes, the most first, then by name in the view;
- `historyOrder(sessions)`: completed first, then by date and time.

Dates stay `YYYY-MM-DD` strings with the existing calendar helpers. No `Date` time zones are used, the same as sessions.

### 4. Web

**`ProgressPage`** (`web/src/pages/ProgressPage.tsx`, in place of `WorkspacePage` for `progress`):
- keeps the period in component state (Week / Month switch, previous / next, next disabled at the current period) and fetches with `api.progress`;
- refetches after an evidence save, and on `LearningProvider` refreshes so a change in the Education Plan shows up;
- names goals and colours them from `useLearning().skills` with `GoalTag`/`GoalDot`. A session whose skill is missing can't happen, because skill deletion removes sessions.

**Layout:**
- the kit's Progress styles (`docs/prototype/detail.css`) are copied unchanged as `styles/kit-detail.css`;
- the kit's `stats` for the three figures;
- a `split` holding the chart and time by skill;
- a `surface` with the history;
- new classes in `app.css` using the roles: completed bars and shares in `--positive`, planned bars in `--secondary-soft`, period navigation in `--secondary`, and goal colours only through `--goal-*`.

**History rows:**
- they are `<details>`;
- a completed row holds a small `EvidenceForm` (note textarea, link input, Save, a toast "Evidence saved" or "Evidence cleared");
- other rows offer "Open the Education Plan", and a current-week session opens directly with `?session=<id>`.

**`SessionDialog`:**
- for a completed session (or once "complete" is ticked) it shows the same `EvidenceForm` fields;
- on save it sends the session update first, then the evidence update when the evidence changed;
- an `http://` link fails in the form with the field named, using the shared schema.

**The rest of the web side:**
- the empty state is replaced by the per-section empty texts. With no sessions at all, the view still renders, with zero figures and the kit's empty history line;
- `useAssistantPage` registers the shown period (`{ unit, from }`) and no services. The browser sends it as `context.period`; the server reads that period's sessions itself (`periodSessions` in `progress.service.ts`) and gives the model its figures and time by skill with skill names, never evidence. Figures are never taken from the browser.

### 5. Copy and legal

- **New strings:** EN/DE strings under `copy.views.progress` (figures, chart legend, accessible bar labels, history states, evidence labels, placeholder, errors) and `copy.plan.session` (the evidence fields).
- **Skill removal:** the `removeConfirm` texts for one skill and for several say that sessions, logged time and evidence are removed.
- **Legal:** `copy.legal` privacy lists evidence notes and links among stored learning data.

## Risks / Trade-offs

- **[Risk] A learner's `today` drifts across a period boundary near midnight.** → The same one-day plausibility window as sessions applies. The client derives `from` from its own `today`, and the server only refuses periods after the current one.
- **[Risk] Evidence links could point anywhere.** → Only https is accepted, and links are rendered with `rel="noopener noreferrer"` and `target="_blank"`. They are never fetched or previewed, the same as resource links.
- **[Trade-off] Deleting a skill loses its history.** → This is the existing rule, kept. The confirmation now says so, and setting a goal to Established keeps everything.
- **[Trade-off] A month view reads up to ~200 sessions in one request.** → That's within the repository's 500 cap and an indexed `ownerId` + `date` range. There's no paging.

## Migration Plan

- **Rollout:** there are new optional fields with `""` defaults, so the deploy is in place: rebuild `api` and `web`.
- **Rollback:** redeploy the previous images. Stored evidence fields are ignored by the old code.
