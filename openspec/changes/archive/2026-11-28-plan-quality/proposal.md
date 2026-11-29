# Proposal: plan-quality

## Why

Plans from the configured model are too vague to act on. A real run for "Kotlin Multiplatform, exploring → independent, build a camera demo" produced:
- generic titles ("Explore … architecture");
- outcomes cut off at 200 characters;
- 90-minute sessions with no steps, no result and no way to tell they are done;
- resources unrelated to any session.

The causes are on llmon's side:
- the answer shape only asks for a title and an outcome;
- the model knows almost nothing about the learner;
- one unchecked pass decides the result.

## What Changes

- **Richer sessions.** Each planned session gains:
  - 3–5 concrete steps with minutes that add up to the session's duration;
  - a deliverable: what the learner has at the end;
  - a "done when" check the learner can verify themselves;
  - references to the plan's suggested resources it uses.

  The preview and the session dialog show them, and accepted sessions store them. Manual sessions and older sessions simply have none.
- **Learner context for the model.** The plan request includes:
  - a short definition of each level;
  - the experience entries related to the goal, and the brief review's verdict and note for the requirements behind it;
  - the learner's Established skills;
  - the sessions they already completed for this goal (so a new week continues instead of restarting).
- **Learner input in the plan builder.** Three optional fields are sent with the request:
  - "By the end of this week I want to…";
  - a preferred way to learn (hands-on, reading, video, mixed);
  - setup notes (tools, devices).

  The preferred way and setup notes are remembered in this browser only.
- **Prompt and quality gate.**
  - The prompt gains one worked example and explicit rules: no "explore / understand / learn about" titles, every session produces something, outcomes of at most 25 words.
  - Code checks every answer against these rules. When sessions fail, llmon asks the model once to revise them, naming the problems.
  - Template plans get steps, a deliverable and a check too.
- **Evaluation.** A script runs a fixed set of sample goals (no personal data) against the configured model and scores each plan with the same checks, so changes to prompts or models can be compared.
- **Privacy text** names the additional data sent to the model and what the browser remembers.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `education-plan`: sessions carry steps, a deliverable, a done-when check and their resources; plan requests use the learner's context and builder answers; answers pass a quality gate with one revision. The change adds requirements only. It builds on the `education-plan` change, which should be archived first.

## Impact

- **Shared:**
  - `shared/src/plans.ts`: session and draft schemas, `PLAN_LIMITS`, quality checks, normalising, template wording;
  - EN/DE copy, including the legal texts.
- **Server:**
  - `server/src/plans/` (prompt, service, context gathering, revision pass);
  - `server/src/sessions/` (new fields, list by skill);
  - `server/src/models/session.model.ts`;
  - `server/src/scripts/planEval.ts` (new);
  - the inference smoke script;
  - prompt, unit and database tests.
- **Web:** `PlanBuilderDialog`, `SessionDialog`, `SessionRows` (step count), styles.
- **No new dependency or service.** The model stays the operator's choice. A plan may take a second model call (about +10–20 s on the current model) when the first answer fails the checks.
- **Out of scope** (separate changes):
  - a multi-week roadmap per goal;
  - verified or curated resource links;
  - a separate planning model;
  - ticking off individual steps.
