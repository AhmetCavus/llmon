# Tasks

## 1. Shared contracts and progress rules

- [x] 1.1 Add `evidenceNote` and `evidenceLink` (default `""`) to `sessionSchema`, and add `sessionEvidenceSchema` (note trimmed ≤ 1,000, link `""` or https ≤ `PLAN_LIMITS.url` via `httpsUrl`, error `invalid_url`) to `shared/src/plans.ts`. Verify that the new cases in `shared/tests/plans.test.ts` pass: an http link is refused, an empty pair is accepted, and an overlong note is refused.
- [x] 1.2 Create `shared/src/progress.ts` with `periodOf`, `progressPeriod`, `shiftPeriod`, `isPeriodStart`, `progressSummary`, `progressBuckets`, `timeBySkill` and `historyOrder`, plus the `progressQuerySchema` and `progressSchema` contracts, and export them from `index.ts`. Verify that a new `shared/tests/progress.test.ts` covers the spec scenarios: 45/90/45 with one done gives 45 of 180, 1 of 3 and 1 skill; the Tuesday/Thursday week chart; month buckets cut to the month; the 75/25 % ranking; history order; and month and year steps including December → January.
- [x] 1.3 Add `progress(unit, from, today)` and `sessionEvidence(id, input)` to `LlmonApi`. Verify that `npm run check` passes for shared.

## 2. Server

- [x] 2.1 Add the two evidence fields to `SessionRecord` and the `LlmonSession` schema (default `""`), and map them in `sessions.repository.ts` (`toSession`), plus an `updateEvidence(ownerId, id, fields)` that writes only those fields and `updatedAt`. Verify that the server type check passes and that old records read with empty evidence.
- [x] 2.2 Add `PUT /sessions/:id/evidence` as a route, a controller function and a service `saveEvidence`. It is not found for another account's or a missing session, gives `409 not_complete` for an open session, works for any week and leaves other fields alone. Make sure `update` keeps evidence when a session is reopened. Verify with cases in `server/tests/api.integration.ts` run by `npm run test:database`: save, clear, refuse http, refuse an open session, a foreign account's session reads as not found, and reopening keeps the evidence.
- [x] 2.3 Create `server/src/progress/` (`progress.routes.ts`, `progress.controller.ts`, `progress.service.ts`) and mount it at `/progress` after the session check in `index.ts`. The service checks `today`, the period start and that the period is not after the current one, then reads `sessions.repository.listBetween`. Verify with integration cases: last week and a past month return their sessions, next month and a non-Monday `from` give `400 invalid_input`, another account's sessions never appear, and a router or controller has no repository import.

## 3. Web

- [x] 3.1 Build an `EvidenceForm` component (note textarea, https link input, Save, shared-schema errors naming the field, toasts "Evidence saved" and "Evidence cleared"), with its EN/DE copy. Verify that the locale key-equality test passes.
- [x] 3.2 Build `ProgressPage`:
  - the Week / Month switch, previous / next with next disabled at the current period, and the period label;
  - the three figures, the completed-vs-planned chart with accessible bar labels, and time by skill in goal colours;
  - the history `<details>` rows: evidence for completed rows, "Open the Education Plan" otherwise, and a direct session link in the current week.

  Wire it to `/progress` in place of `WorkspacePage`, and add the role-based styles to `app.css`. Verify in the browser (dark, light, phone width) against `renderProgress` in the prototype, with no horizontal scroll and no console errors.
- [x] 3.3 Show `EvidenceForm` fields in `SessionDialog` for a completed session (or once it's ticked complete). Save the session update first, then the evidence when it changed. Verify in the browser that evidence saved in the dialog shows in Progress and the other way round.
- [x] 3.4 Register `useAssistantPage` context on Progress (the period label, summary, and time by skill with skill names) and no services. Verify that asking "How much time have I logged?" on Progress uses the shown period's minutes, with a stub model as in the tour recording.
- [x] 3.5 Update the skill `removeConfirm` texts (one and several) to name sessions, logged learning time and evidence, and the `copy.legal` privacy text to list evidence notes and links, in EN and DE. Verify that the locale test passes and that the privacy page shows the new sentence.

## 4. Docs and integration

- [x] 4.1 Update `AGENTS.md`:
  - Structure: the `progress/` feature;
  - Language model / Workspace: evidence rules (https only, never fetched, completed sessions only, any week) and figures from `shared/src/progress.ts`.

  Also update `README.md` (Status line and the Workspace row; Progress is no longer an empty state). Verify that Prettier passes.
- [x] 4.2 Run the full verification: `npm run check`, `npm test`, `npm run build`, `npm run test:database` (throwaway `llmon_test_*` database) and `npm run verify:infrastructure`. All must pass.

## Workflow follow-up

- Deploy `api` and `web`, then check `/progress` live.
- Archive the change with `/opsx:archive` once it's reviewed.
