# Tasks

## 1. Shared contracts and rules

- [x] 1.1 Extend `shared/src/plans.ts` with the session fields (D1), defaulting to empty:
  - `steps` (`{ text, minutes }`, empty or 3–5), `deliverable` and `doneWhen` on drafts and sessions;
  - `resourceUrls` on drafts and `resourceIds` on sessions;
  - the new `PLAN_LIMITS` entries (step text 140, deliverable 160, doneWhen 200, outcome words 25, aim 200, setup 200);
  - `aim`, `style` (`hands_on | reading | video | mixed`) and `setup` on `planPreviewInputSchema` (D6).

  Verify with `shared/tests/plans.test.ts`: old session JSON without the fields still parses, and too many steps or too-long texts are refused.
- [x] 1.2 Add `fitSteps(steps, minutes)` (D2). Verify with tests: for durations 15–120 in steps of 5 and assorted model splits (20/30/20 for 90, 1/1/1, 100/100/100), the steps add up exactly, each is at least 5 minutes, and each is a multiple of 5 where the total allows.
- [x] 1.3 Add `checkPlanSession(session, locale)` with the EN/DE vague-title list and the `vague_title`, `long_outcome`, `steps` and `deliverable` codes (D3). Verify with tests:
  - "Explore …", "Understand …", "Get familiar with …", "Erkunde …" and "Einführung in …" are flagged;
  - "Build a camera preview with CameraX" and "Write an expect/actual camera contract" pass;
  - a 26-word outcome fails;
  - a missing deliverable fails.
- [x] 1.4 Rework `normalisePlanAnswer` for the new shape:
  - clean the text without mid-sentence clipping (over-limit text is a check failure);
  - apply `fitSteps`;
  - map each session's resource titles to the URLs of suggestions kept from the same answer;
  - add a per-slot merge `mergeRevision(original, revised, template)` that takes the first passing version.

  Verify with tests: references to unknown titles are dropped, and a slot failing in both answers gets the template while passing slots keep the model's wording.
- [x] 1.5 Extend `templateWording` and the EN/DE template copy with steps, a deliverable and a done-when per slot (D8). Add copy for:
  - the builder fields;
  - the "Improving the plan …" progress text;
  - the session dialog's Steps, Deliverable, Done when and Resources labels;
  - the step count in session rows.

  Verify that template sessions pass `checkPlanSession` structurally (steps and deliverable present) and that the equal-keys locale test passes.

## 2. Server

- [x] 2.1 Add `steps`, `deliverable`, `doneWhen` and `resourceIds` to `LlmonSession` and `toSession` with empty defaults. Rescale steps with `fitSteps` when an update changes `minutes` (D1). Add `listDoneForSkill` and the `(ownerId, skillId, done)` index. Verify with a database test: a manual session reads back with empty fields, and resizing a planned 90-minute session to 60 gives steps adding up to 60.
- [x] 2.2 Rewrite `server/src/plans/plan.prompt.ts`:
  - the new `PLAN_SCHEMA`;
  - `PLAN_INSTRUCTIONS` with the level table, the rules and one generic worked example (D7);
  - fenced context sections: experience, verdicts, established skills, completed sessions, builder answers;
  - `revisionMessages(first, problems, locale)`.

  Verify in `server/tests/prompts.test.ts`: `PLAN_SCHEMA` passes the strict-schema test, every learner-written section stays inside its tags (including the aim and setup), and the revision turn names each failing session.
- [x] 2.3 Add `server/src/plans/plan.generate.ts` with `generatePlan`: first call, check, at most one revision call, merge, progress `1/2` then `2/2` (D3, D4). It must not touch any repository. Verify with unit tests on a fake streaming provider: a passing answer makes one call; a vague title makes exactly two calls and shows the revised title; an unreadable second answer keeps the passing first-answer slots.
- [x] 2.4 Add `planContext` to `plans.service.ts` (D5) and pass the context and builder answers to `generatePlan`. On apply:
  - save `steps`, `deliverable` and `doneWhen`;
  - map kept `resourceUrls` to saved resource ids;
  - drop references to unkept suggestions.

  Verify with database tests using the stub model:
  - the request includes a cited experience entry, the review note and a completed session of the goal, and nothing of another learner;
  - an answer with a vague title triggers a second stub call;
  - after apply the session lists only the resource ids that were kept;
  - the builder answers reach the request and are not stored.

## 3. Web

- [x] 3.1 `PlanBuilderDialog`:
  - the aim, style and setup fields, remembering style and setup through `readStored`/`writeStored`;
  - steps, deliverable, done-when and per-session resources in the preview;
  - "Improving the plan …" while part 2 runs.

  Verify with the browser check: style is preselected on the second open and the aim is empty.
- [x] 3.2 `SessionDialog` shows steps with minutes, the deliverable, the done-when check and the linked resources (links in a new tab, "Unverified"), with no empty sections for manual sessions. `SessionRows` shows the step count. Verify with the browser check in light and dark, in German and at phone width without horizontal scroll.

## 4. Legal, docs and evaluation

- [x] 4.1 Update the privacy text in EN and DE:
  - the plan request now includes related experience entries, review notes, Established skill names, completed sessions for the goal and the builder answers;
  - the browser remembers the preferred style and setup notes;
  - update the cookie-settings text and the "last updated" date.

  Verify on `/privacy` in both languages.
- [x] 4.2 Add `server/src/scripts/planEval.ts` with 8–10 fixed fixtures and the per-fixture and summary output (D9). Extend the inference smoke script to print the plan's step and deliverable counts. Document both in the README and `AGENTS.md` (plan rules: steps, quality gate, one revision). Verify by running the eval script against the configured model and recording its summary in design.md under "Measured with the configured model".
- [x] 4.3 Full verification: `npm run check`, `npm test`, `npm run build`, `npm run test:database`, `npm run verify:infrastructure` and Prettier. Then a real plan end to end on an isolated test database with the configured model, confirming concrete titles, steps adding up and no cut-off outcomes. The test database must be dropped afterwards.

## Workflow follow-up

- Archive the `education-plan` change before applying this one (its requirements become the main `education-plan` spec).
- Rebuild the llmon stack after the change is applied, then run the smoke and eval scripts inside `llmon-api`.
