# Proposal

## Why

Progress is the fourth workspace view and still shows a "being built" placeholder. Learners can complete sessions, but llmon forgets them once the week is over: the sessions API only serves the current week, and a completed session has nowhere to keep what it produced. The product spec ("Learning progress") asks for completed learning time per period, time by skill, a session history and evidence attached to the session that produced it. The design kit (`renderProgress` in `docs/llmon-prototype.html`) shows how.

## What Changes

- **Progress view** replaces the placeholder at `/progress`:
  - a Week / Month switch and previous / next navigation; it cannot go past the current period;
  - three figures: learning time (completed of planned), sessions completed (of all in the period) and skills practised;
  - a chart of completed against planned minutes per day (Week) or per week (Month);
  - time by skill, ranked, in each goal's colour;
  - a session history for the period: completed sessions first, each opening to its evidence (completed) or a link to the Education Plan (not completed).
- **Past periods are readable.** A new read-only progress endpoint returns the learner's sessions of a past or current week or month. Moving, resizing and adding sessions stay limited to the current week.
- **Evidence on completed sessions:** a note (up to 1,000 characters) and an optional https link, such as a repository. Learners can add, change or clear it from the session history and from the session dialog, in any week, but only for a completed session. The link is shown and opened, never fetched. Reopening a session keeps its evidence.
- **The totals are worked out in `shared`.** Learning time, planned time, the chart buckets, time by skill and history order are pure functions with tests, the same in browser and tests.
- **Goal deletion says what it removes.** Deleting a skill already deletes its sessions (education-plan). The confirmation now says that this includes logged learning time and evidence.
- **The assistant** knows the shown period's totals on the Progress page, so it can answer "How much time have I logged?". There are no new assistant actions.
- **The privacy text** says that llmon stores evidence notes and links.

## Capabilities

### New Capabilities

None. The view belongs to the existing `learning-progress` capability.

### Modified Capabilities

- `learning-progress`: the general requirement is made concrete as periods, figures, the chart, time by skill, history, evidence and its rules, and readable past periods.
- `education-plan`: the session dialog shows evidence fields for a completed session, and deleting a skill warns that its logged time and evidence go with it.

## Impact

- **shared:**
  - `plans.ts` and `contracts.ts`: the session gets `evidenceNote` and `evidenceLink`, plus an evidence-update schema;
  - a new `progress.ts`: periods, summary, chart buckets, time by skill, history order, with tests;
  - `LlmonApi`: `progress(...)` and `sessionEvidence(...)`;
  - EN/DE copy for the view, evidence, the skill-delete warning and legal privacy.
- **server:**
  - the session model and repository get the two evidence fields (defaults `""`, no migration);
  - a new `progress/` feature (routes → controller → service), whose service reads through `sessions.repository` and checks the period against the learner's `today`;
  - `PUT /sessions/:id/evidence` in the sessions feature.
- **web:**
  - `ProgressPage` replaces `WorkspacePage` for `progress`;
  - `SessionDialog` gets the evidence fields for completed sessions;
  - the skill-delete confirmation copy changes;
  - `useAssistantPage` context on Progress.
- **admin:** none. Evidence stays content that the admin API never returns.
- **No new dependencies and no model calls.**
