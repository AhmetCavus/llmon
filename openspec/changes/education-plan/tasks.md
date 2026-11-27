# Tasks

## 1. Shared plan rules and contracts

- [ ] 1.1 Add `shared/src/plans.ts` with the session and resource contracts (D1), the input schemas for preview, apply, session create and update (with limits), `weekOf(today)`, `sessionCount`, `splitBudget` and the priority rule (D3). Verify with `shared/tests/plans.test.ts`: for every budget from 30 to 600 in 15-minute steps the parts add up to the budget and stay within 15–120 minutes, the week runs Monday to Sunday across a month and year boundary, and a mandatory brief source gives High priority
- [ ] 1.2 Add `placeSessions` and `overlaps` (D4). Verify with tests:
  - placement starts after `now` on today;
  - it uses only 09:00–21:00 on a 30-minute grid;
  - it never overlaps existing sessions or earlier drafts;
  - it spreads across days before sharing a day;
  - it returns `full` when the drafts don't fit;
  - a session crossing midnight is refused
- [ ] 1.3 Add `normalisePlanAnswer`, the template plan and the suggestion checks (D5). Verify with tests:
  - an empty or unreadable answer gives the template;
  - missing titles are filled per slot;
  - text is trimmed and limited;
  - a suggestion without https, provider or reason is dropped, as are duplicate links;
  - the session count always equals the drafts
- [ ] 1.4 Add the `LlmonApi` client methods (preview, plan job, cancel, apply, sessions CRUD, resources list and delete) and the EN/DE copy for the Education Plan, build dialog, preview, session dialog, Dashboard plan cards, rail goals, errors (`session_overlap`, `week_full`, `not_a_goal`) and template session titles. Verify that the equal-keys locale test passes and `npm run check` is clean

## 2. Sessions and resources (server)

- [ ] 2.1 Add the `LlmonSession` model (index `(ownerId, date)`) and the `LlmonResource` model, and register both in `OWNED_COLLECTIONS`. Add `sessions/` and `resources/` as router → controller → service → repository with `ownedRecord`:
  - list a week;
  - create by hand;
  - update (with the overlap check, `409 session_overlap` naming the other session, and `doneAt`);
  - delete;
  - list and delete resources;
  - enforce the `today` window (±1 day) and the limits.
  
  Verify with `npm run test:database`: CRUD, an overlap refusal, a foreign id gives 404, a date outside the week is refused, the account limits, and account deletion leaves no sessions or resources
- [ ] 2.2 Make deleting a skill delete its sessions and resources through their repositories. Verify with a database test: a skill with two sessions and one resource leaves none behind

## 3. Plan building (server)

- [ ] 3.1 Add `plans/plan.prompt.ts`: a strict schema with exactly N sessions, at most 4 resources and 2 certificates; the brief requirements and titles inside `fenced()`; no model named in the wording. Verify with `server/tests/prompts.test.ts`: the schema passes `strictSchema`, fenced text is escaped, and the session count and durations appear in the prompt
- [ ] 3.2 Add `plans/` (router → controller → service):
  - `POST /plans/preview`, which checks ownership and that the skill is a goal (`409 not_a_goal`), then either starts a `plan` model job (1 step, 30 per hour) or returns the template preview when the model is unavailable or `template: true`;
  - `GET|DELETE /plans/jobs/:jobId`;
  - `POST /plans/apply`, which re-validates the week, bounds and overlap against the stored sessions, then saves the sessions and the accepted resources, skipping duplicate links.

  Verify with database tests using the stub model:
  - a model preview with durations that add up to the budget and its suggestions;
  - an unusable answer falls back to the template;
  - a template preview without a model;
  - a full week returns `full`;
  - apply saves only what was posted;
  - an overlapping or out-of-week apply is refused;
  - another account's job id gives 404;
  - the hourly limit
- [ ] 3.3 Extend `scripts/inferenceSmoke.ts` with a plan step for a sample goal against the configured model, and print whether the answer was used or fell back to the template. Verify by running it on a dev instance with the shared Ollama

## 4. Web

- [ ] 4.1 Extend `LearningProvider` with this week's sessions, resources and a `today` that updates when the date changes, plus helpers for session state (Today, Scheduled, Complete) and time scheduled. Verify with `npm run check` and the browser check in 5.1
- [ ] 4.2 Add `EducationPage`:
  - the header with "Build a plan" and "Add session";
  - the Week, Priorities and Resources tabs, using the kit's `edu-week`, `edu-event` and `edu-session` classes;
  - the remaining count;
  - the empty states: no goals leads to Skills, goals without sessions shows "Build a plan".

  Route `education` to it instead of the generic view. Verify against `docs/screens/education-*.png` and `phone-education.png` in both themes
- [ ] 4.3 Add `PlanBuilderDialog`:
  - goal and minutes;
  - job progress with cancel, and "Use a template plan" after a failed or unavailable model;
  - the preview with sessions, unverified suggestions (new-tab links, Keep or Dismiss), "Add to week" and "Adjust plan", and the week-full message.

  Verify in the browser check that closing the preview saves nothing
- [ ] 4.4 Add `SessionDialog` (day within the week, start, minutes, priority, "Session complete", Save, Delete, the overlap message) and "Add session" for a goal. Verify in the browser check that completing a session updates the remaining count and the Dashboard
- [ ] 4.5 Extend the Dashboard with "Planned this week", "Up next" and "This week's learning" with "Full plan", following `docs/screens/dashboard-*.png`. Add "Your skill goals" with "Add skill" to the Shell rail and drawer, and let `/skills?skill=<id>` open that skill. Verify in the browser check that a new goal from a brief review appears in the rail without reloading

## 5. Legal, docs and verification

- [ ] 5.1 Update the privacy text (sessions, resources, the model reading goals and brief requirements, links not checked) and the terms ("Suggestions": links may be wrong), in EN and DE, with the new updated date. Update `AGENTS.md` (feature folders, `OWNED_COLLECTIONS` list, plan rules in `shared/src/plans.ts`) and the README feature list. Verify that the locale test passes and the legal pages render
- [ ] 5.2 Run `npm run check && npm test && npm run build && npm run test:database && npm run verify:infrastructure`. Run a Playwright check with the stub model on a throwaway database that covers:
  - build a plan for a goal, keep one suggestion, and add it to the week;
  - Week, Priorities and Resources;
  - edit, complete and delete a session, including an overlap refusal;
  - the template plan without a model;
  - the Dashboard cards and the rail goals;
  - both themes and phone width;
  - no console errors.

  Drop the test database afterwards
- [ ] 5.3 Rebuild the llmon stack, run the smoke test (including the plan step) in `llmon-api` against the configured model, and build one real plan end to end on a throwaway instance. Record the measured time and how usable the suggestions were in `design.md`

## Workflow follow-up

- Review the change, commit when the user asks, and archive it with `/opsx:archive`.
