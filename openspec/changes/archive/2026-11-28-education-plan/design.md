# Design

## Context

- **Where the goals come from:** `skill-review-matching` gave llmon learning goals: `LlmonSkill` records with status `learning`, a `target` level, an `outcome`, and `sources` that may point to a brief requirement (`{ kind: "brief", briefId, requirementId }`).
- **Reused pieces:** the model runs through `structuredAnswer` on the `modelJobs` queue, and shared pure rules decide what the learner sees. A CV import also previews first, and saves only when the learner applies it.
- **Server layering:** router → controller → service → repository. Only repositories touch models, and every model is owned and listed in `OWNED_COLLECTIONS`.
- **Current views:** the Education Plan view is the generic empty state in `WorkspacePage`. The Dashboard shows skills to review and briefs.
- **The prototype** (`docs/prototype/education.js`) shows the intended behaviour:
  - split a budget into sessions;
  - put them in free 30-minute slots between 09:00 and 21:00 that don't overlap, spread across days;
  - a preview with "Add to week" or "Adjust plan";
  - a session dialog with day, time, minutes, priority and done;
  - Priorities sorted by priority, then time.

## Goals / Non-Goals

**Goals:**

- **Code owns the plan:** the number of sessions, durations, placement and priority are decided by code, deterministic and tested. The model only supplies wording (titles, outcomes) and suggestions.
- **Dates:** the learner's local calendar date and time are the only time model; the server stores no time zone.
- **Same path with or without a model:** the template plan and the model plan share placement and the preview UI.

**Non-Goals:**

- **No recurring sessions, other weeks or calendar sync:** sessions are one-off entries in the current week.
- **No link checking:** llmon never fetches or verifies resource links.
- **No time logging or evidence:** session evidence and time statistics belong to learning-progress. Here, `done` is a flag with `doneAt`.

## Decisions

### D1 Data model

- **`LlmonSession`:**
  - Fields:
    - `ownerId`, `skillId`;
    - `title` (≤120 characters), `outcome` (≤300);
    - `date` (`YYYY-MM-DD`, the learner's local date) and `start` (`HH:MM`);
    - `minutes` (5–480);
    - `priority` (`high | normal | low`);
    - `done` with `doneAt`;
    - `source` (`model | template | manual`);
    - `createdAt`, `updatedAt`.
  - Index `(ownerId, date)`.
  - A session must end by 24:00 on its day.
  - Limits: 2000 sessions per account, 40 per week.
- **`LlmonResource`:**
  - Fields:
    - `ownerId`, `skillId`;
    - `kind` (`resource | certificate`);
    - `title` (≤120 characters), `provider` (≤80);
    - `url` (https, ≤500);
    - `why` (≤300);
    - `source: "model"`;
    - `createdAt`.
  - Duplicates by `(skillId, url)` are skipped when saving.
  - Limit: 500 per account.
- **Registration:** both models go into `OWNED_COLLECTIONS`, so account deletion removes them.
- **Deleting a skill** deletes its sessions and resources. The skills service calls both repositories, as it already does for brief citations.
- **A skill that leaves `learning`** keeps its sessions (the spec requires this). The UI still shows the skill's name for them.
- **Why local date and time instead of UTC instants:** a session is "Thursday 18:00 for me". Storing local values keeps it there when the learner travels, and avoids server-side time-zone handling. llmon needs "this week" only relative to the learner's own today.

### D2 "Today" and the current week

- **The browser sends its local `today` (`YYYY-MM-DD`) and `now` (`HH:MM`)** with the requests that need them: preview, apply, and the session list.
- **The server accepts `today` only within ±1 day of its UTC date,** which covers every time zone. Otherwise it answers `400 invalid_input`.
- **`weekOf(today)`** in `shared/src/plans.ts` returns the ISO week, Monday to Sunday, as dates.
- **The session list** is `GET /sessions?week=<monday>`.
- **Not chosen:** storing the learner's time zone as a setting. It's an extra preference to keep correct, and nothing else needs it yet.

### D3 Budget, session count and durations (pure, `shared/src/plans.ts`)

- **Budget input:** 30–600 minutes, in 15-minute steps.
- **`sessionCount(budget)`:** `ceil(budget / 90)`, so each session is at most 90 minutes.
- **`splitBudget(budget, count)`:** equal parts rounded down to 5 minutes. The rest goes to the last session, so the parts always add up to the budget.
- **Bounds:** these rules keep every session between 15 and 120 minutes. A test checks every allowed budget.
- **Priority:**
  - `high` when one of the goal's brief sources is a mandatory requirement;
  - `normal` otherwise;
  - the learner can change it.
- **Not chosen:** letting the model choose durations or priorities. The spec requires the durations to add up to the budget, and with code the result is predictable.

### D4 Placement (pure, `shared/src/plans.ts`)

`placeSessions(drafts, existing, { today, now })`:

- **Days:** from today (from the next 30-minute step after `now`) to Sunday, between 09:00 and 21:00, on a 30-minute grid.
- **Order:** drafts are placed one after another. Days that don't yet hold a draft from this plan come first, then the earliest free slot.
- **No overlap:** with `existing` sessions or with earlier drafts.
- **Result:** either the placed sessions, or `{ full: true }` when any draft doesn't fit. The preview then says the week is full and suggests a smaller budget.
- **The same overlap check** (`overlaps(session, others)`) runs when a session is edited or added by hand. It names the conflicting session's title in a `409 session_overlap` answer.

### D5 Building a plan: preview job, then apply

- **Starting a preview:** `POST /plans/preview { skillId, minutes, today, now, template?: boolean }`.
  - The skill must be the learner's own and `learning`; otherwise the answer is 404 or `409 not_a_goal`.
  - Code computes the count, durations and priority first.
  - **When a model is available and `template` isn't set,** it starts a `modelJobs` task of kind `plan` (one step, at most 30 per hour, a 15-minute step timeout) and returns `{ job }`.
  - **Otherwise** it builds the template preview synchronously and returns `{ preview }`.
- **Following the job:** `GET|DELETE /plans/jobs/:jobId`. A finished job carries the `preview`.
- **The model task:**
  - The prompt (`plans/plan.prompt.ts`) gets the goal's name, current level, target, intended outcome, the exact session count and durations, and the related brief requirement texts and brief titles inside `fenced()` tags.
  - It asks for exactly that many sessions (`title`, `outcome`), up to 4 resources and up to 2 certificates (`title`, `provider`, `url`, `why`).
  - The schema is strict and nothing is logged.
- **`normalisePlanAnswer(raw, drafts)`** (shared, tested):
  - It trims and limits the text fields.
  - It takes the usable sessions in order. Any slot without a usable title gets that slot's template title and outcome.
  - When no title is usable at all, the whole preview becomes the template (`source: "template"`, with a note).
  - It keeps only suggestions with an `https://` link that parses, a host with a dot, a provider and a reason, and drops duplicate links.
  - A failed model call (unavailable or timeout) fails the job. The UI then offers "Use a template plan", which calls the preview with `template: true`.
- **Template wording:** `Work through a <skill> example`, `Practise <skill> on a small task`, … The last session is `<outcome>` (or `Build a small <skill> demo`), as in the prototype. All of this is in EN and DE copy keys, chosen by the request's locale.
- **The preview** = `{ skillId, minutes, sessions: [{ title, outcome, date, start, minutes, priority }], resources: [...], source, full }`. It is placed against the sessions that exist when it is built.
- **Applying:** `POST /plans/apply { skillId, sessions, resources, today }`.
  - The server re-validates the schemas, the current week, the bounds and that nothing overlaps the sessions now stored, then saves the sessions and the accepted resources.
  - The client posts what the learner kept from the preview, the same pattern as CV import's apply. A tampered request can only create the learner's own valid sessions.
- **Not chosen:** having the model place sessions (the spec rules need exact placement), and saving drafts on the server (the preview lives in the job result for its normal lifetime, like CV suggestions).

### D6 API and server structure (all behind `requireAccount`)

- **`plans/`** (`plans.routes.ts` → `plans.controller.ts` → `plans.service.ts` (preview job and apply) → the sessions and resources repositories), plus `plan.prompt.ts`.
- **`sessions/`:**
  - `GET /sessions?week=`
  - `POST /sessions` (by hand, with `source: manual`)
  - `PUT /sessions/:id` (date within the week, start, minutes, priority, done)
  - `DELETE /sessions/:id`
- **`resources/`:** `GET /resources` and `DELETE /resources/:id`.
- **Body limits:** the default 64 kB covers everything.
- **Not chosen:** a single `plans/` folder for everything. Sessions and resources are records with their own lifecycle that later changes (Progress, handoffs) reuse.

### D7 Web

- **`EducationPage`** replaces the generic view for `education`:
  - **Header:** "Build a plan" (primary when the learner has goals) and "Add session". No ellma button.
  - **Tabs:** Week, Priorities and Resources (an `edu-tabs` group). The Week tab is the kit's `edu-week` grid with day columns and `edu-event` buttons, then the session list with `edu-index` numbers, the time, a Done tag or View.
  - **Empty state:** when there are no Learning skills, it links to `/skills`. When there are goals but no sessions, the "Build a plan" call to action is shown.
- **`PlanBuilderDialog`:** goal and minutes, then progress (`JobProgress` via `useModelJob`), then the preview.
  - It lists the sessions with date, time and minutes.
  - Each suggestion has an "Unverified" tag, a new-tab link, and Keep or Dismiss.
  - The footer has "Add to week" and "Adjust plan".
  - A full week shows "Week is full" with "Adjust plan".
- **`SessionDialog`:**
  - day (this week's dates), start time, minutes, priority, and "Session complete";
  - Save and Delete;
  - an overlap message naming the other session.
- **`LearningProvider`** also loads `sessions` (this week) and `resources`, and refreshes them after every change. A `today` value updates when the date changes. Shared helpers compute "Today", "Scheduled" and "Complete".
- **Dashboard:** a "Planned this week" stat, an "Up next" card (the next open session from now) and "This week's learning" with "Full plan", following the kit's dashboard screen.
- **Shell rail:** "Your skill goals" lists the Learning skills, each linking to `/skills?skill=<id>`. The Skills page opens that skill's dialog. "Add skill" opens the Skills page's add dialog. The same list appears in the narrow-screen drawer.
- **Styles:** they come from `kit-education.css` and the kit's tokens. Anything extra goes in `app.css`.

### D8 Copy and legal

- **Copy:** all new strings are added to both `en` and `de`.
- **Privacy text:**
  - it now covers the stored sessions and resources;
  - the model reading the goal and its brief requirements to suggest sessions and resources;
  - that suggested links are not checked by llmon.
- **Terms ("Suggestions"):** a resource link may be wrong or outdated, and the learner decides whether to use it. The updated date changes.

## Risks / Trade-offs

- **[Invented or outdated links]** → Every suggestion is marked "Unverified" and opens in a new tab. Only accepted ones are saved, and the learner can delete a resource. llmon never fetches the link, which also avoids server-side request forgery.
- **[The browser's clock or date is wrong]** → `today` is accepted only within ±1 day of the server date. A wrong local time affects only the learner's own placement.
- **[A small model can't follow a strict schema with arrays]** → Missing session titles fall back to the template per slot, missing suggestions are simply left out, and the preview still works.
- **[A goal is built several times in one week]** → Each build places against the stored sessions, so new sessions don't overlap. Duplicates of earlier sessions are possible, and the learner can delete them. The 40-per-week limit caps how far that goes.
- **[A late build on Sunday evening has no room]** → The preview says the week is full and suggests less time. Planning ahead into next week comes with week navigation.

## Migration Plan

- **Additive:** two new collections and no change to existing records. Rolling back means removing the routes and the view; leftover collections are harmless and account deletion still clears them.
- **Deployment:** rebuild the stack, then run the plan smoke check: the smoke script gains a plan step against the configured model.

## Measured with the configured model

Measured on 27 November 2026 with `Qwen/Qwen3-14B-AWQ` (local OpenAI-compatible server) after rebuilding the stack:

- **Smoke check in `llmon-api`:** the plan step answered in 5–13 s for a 180-minute goal (two runs). The answer was used both times, with 2–4 suggestions kept.
- **One real plan end to end** (isolated instance, throwaway database):
  - The brief analysis took 6.6 s.
  - The plan job for the camera requirement (mandatory, so High priority) took 4.6 s.
  - Both session titles were specific to the requirement ("Set up CameraX in a shared KMP module …", "Implement a basic camera preview and capture …"). The outcomes followed the "You can …" form, and the last one restated the goal's intended outcome.
  - The two suggested resources pointed to official documentation (Android Developers, JetBrains). The brief named no certificate, and none was suggested.
  - Applying saved exactly the two sessions and the one kept resource.
- **Usability:**
  - The wording was usable without edits.
  - In an earlier run the model suggested a plausible-looking GitHub link of uncertain existence. This confirms why every suggestion stays marked "Unverified" and is only saved after the learner keeps it.

## Open Questions

None.
