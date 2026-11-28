# Design: plan-quality

## Context

See proposal.md for why. Today a preview works like this:
- `plans.service.preview` makes one `structuredAnswer` call with `PLAN_SCHEMA` (sessions with `title` and `outcome`, resources, certificates);
- `normalisePlanAnswer` clips each field, so outcomes are cut with "…";
- template wording takes over only when a slot has no title.

The model receives the goal's name, level labels, outcome and the requirement texts behind it. Sessions store title, outcome, time, priority and state; resources are saved separately per skill (`addForSkill` skips known links).

The design must:
- stay model-agnostic (strict JSON schemas, no provider features);
- keep code in charge of counts, durations and placement;
- run every model call on the `modelJobs` queue;
- keep the feature folders layered as router → controller → service → repository.

This change depends on the `education-plan` change. Archive it before applying this one.

## Goals / Non-Goals

**Goals:**
- Make plans concrete enough to act on without reading anything else.
- Make plan quality measurable and the result predictable on a 14B local model.
- Keep worst-case latency around twice today's (two model calls).

**Non-Goals:**
- Multi-week roadmaps.
- Checking or curating links (links stay unverified and are never fetched).
- Per-step completion.
- A separate planning model.
- Changing how sessions are placed in the week.

## Decisions

### 1. Session shape: steps, deliverable, done-when, resource references

- **Answer schema.** `PLAN_SCHEMA` sessions become `{ title, outcome, steps: [{ text, minutes }], deliverable, doneWhen, resources: [string] }`. `resources` holds titles of suggestions in the same answer. The schema stays strict: every property is required and no keywords beyond the current set.
- **Stored fields.** Plan drafts and stored sessions gain:
  - `steps` (array of `{ text, minutes }`, empty or 3–5);
  - `deliverable` (up to 160 characters, may be empty);
  - `doneWhen` (up to 200 characters, may be empty);
  - drafts also get `resourceUrls`, stored sessions get `resourceIds`.

  All default to empty, so existing sessions and manual sessions stay valid without a migration.
- **Linking resources by URL.** A draft refers to suggestions by URL, the stable key a preview already uses. On apply, after `addForSkill`, the service lists the skill's resources once and maps each kept URL to its id. URLs the learner did not keep are dropped.
  - *Alternative:* index into the preview's resource list. Rejected because the learner can untick suggestions, which shifts the indices.
- **Resizing.** When a session's duration changes in the dialog, the server rescales its steps proportionally, using the same rounding rule as below. That keeps the "steps add up" promise.
- **Deleting a resource.** A deleted resource is not removed from sessions. The dialog shows only ids that still resolve. One fewer write path, and the effect is invisible.

### 2. Step minutes are fixed by code

`fitSteps(steps, minutes)` in `shared/src/plans.ts`:
1. rescale proportionally;
2. round each step to 5 minutes, with at least 5 per step;
3. put the remainder on the last step.

Small models often get arithmetic slightly wrong. Rejecting those answers would waste the revision call on something code can fix.

### 3. Quality gate in shared code, one revision by the model

`checkPlanSession(session, locale)` returns a list of problem codes:
- `vague_title`: the title starts with a word from a short EN/DE list, such as explore, understand, learn about, get familiar, overview of, introduction to, erkunden, verstehen, kennenlernen, sich vertraut machen, Überblick, Einführung in;
- `long_outcome`: more than 25 words;
- `steps`: fewer than 3 or more than 5 usable steps;
- `deliverable`: missing.

Fields are cleaned before checking, but nothing is clipped mid-sentence. Text over the storage limit counts as a failure, not a cut.

When any session fails, the plan task makes a second call:
- the original messages;
- the first answer as an assistant turn;
- a user turn listing each failing session number with plain-language problems ("Session 1: the title starts with 'Explore'; name what the learner does").

The revised answer is normalised again. Each slot takes the first passing version: revised, then original, then template.
- *Alternative:* a separate "critic" prompt that scores the plan. Rejected: it costs an extra call even for good plans, and the checks that matter are mechanical.
- *Alternative:* sampling several answers and picking the best. Rejected because of latency on a CPU or single GPU.

Job progress reports `part 1/2` and `part 2/2`, so the builder's progress text can say "Improving the plan …".

### 4. Generation separated from data access

The model step moves into a new `server/src/plans/plan.generate.ts`. Its `generatePlan(input, signal, progress)` does the first call, the checks, the revision and normalising. It takes plain data (goal, durations, context, answers, locale, template) and touches no repository.
- `plans.service.preview` gathers data through repositories and calls it.
- `scripts/planEval.ts` calls it with fixtures.

This keeps the layering rule and makes the eval script exercise exactly the production path.

### 5. Learner context gathered by the plan service

A new `planContext(ownerId, skill, requirements)` in `plans.service.ts` assembles, all owner-scoped:
- **Related experience:** entries in `skill.experienceIds`, plus entries cited by brief matching results for the requirements behind the goal. At most 6, each as organisation · role · skills · description clipped to 300 characters.
- **Review verdicts:** for each requirement behind the goal, the match state and note.
- **Established skills:** names only, at most 30.
- **Completed sessions for this goal:** the 10 most recent done sessions, as title, outcome and deliverable. This needs a new `sessions.repository.listDoneForSkill(ownerId, skillId, limit)` with an `(ownerId, skillId, done)` index.

Level meanings are a fixed table in the prompt, not data:
- new: has not used it;
- exploring: tried tutorials;
- practising: used it in small projects with help;
- independent: delivers real work alone;
- advanced: designs and teaches it.

Everything the learner wrote, including experience entries, builder answers and brief text, goes inside `fenced()` sections.

### 6. Builder answers

`planPreviewInputSchema` gains:
- `aim` (up to 200 characters, default empty);
- `style` (`hands_on | reading | video | mixed`, default `mixed`);
- `setup` (up to 200 characters, default empty).

They are passed to the prompt only, never stored on the server and never logged. The web builder remembers `style` and `setup` with `readStored`/`writeStored` under `llmon.plan.style` and `llmon.plan.setup`. `aim` is per plan and starts empty.

### 7. Prompt

`PLAN_INSTRUCTIONS` is rewritten around the new shape, with:
- the level table;
- the rules: imperative, specific titles, no vague verbs; every session produces a deliverable; steps are things to do, not topics; outcome of at most 25 words starting with "You can"; build on completed sessions and existing experience; honour the preferred style and setup; the last session's deliverable serves the week aim or else the goal's outcome;
- one compact worked example of a single good session, generic and not about the learner's skill, so it cannot be copied verbatim into the answer.

The resource rules stay as they are (official sources preferred, empty rather than guessed), and each session's `resources` must name titles from the answer's own list.

### 8. Templates

`templateWording` gains steps, a deliverable and a check per slot from locale copy. Example pattern:
- steps: review the previous result (10%), work through the core task of the slot (60%), write down what worked (20%), check against the done-when (10%);
- deliverable and check: wording built from the goal's name and outcome.

Templates are generic by nature, but now actionable. The quality gate does not apply to templates.

### 9. Evaluation script

`server/src/scripts/planEval.ts` holds 8–10 fixed fixtures, covering EN and DE, programming, a language skill, a certificate-driven goal, and with and without completed sessions or experience. It:
- runs `generatePlan` sequentially;
- prints per fixture: source (model or template), whether a revision was needed, problem codes before and after, resource count and duration;
- prints a summary at the end: share of sessions passing first time and after revision, and average time.

It never stores anything and is documented next to the inference smoke script. The smoke script prints the step and deliverable count of its plan.

## Risks / Trade-offs

- **Longer prompt and answer:** each answer is roughly three times longer, so each call takes longer (about 15 s → 25–35 s on the current model). → One revision at most; the progress text says what is happening; the job timeout stays as it is.
- **The word list for vague titles is a heuristic.** It can miss vagueness or flag a fine title such as "Understand-first refactoring". → Keep the list short and anchored to the first word. Covered by unit tests. The eval script shows how often it fires.
- **More personal data reaches the model** (experience descriptions, completed sessions, builder answers). → The same configured model already reads experience for brief matching. The privacy text is updated, and nothing is logged.
- **Revision can make things worse.** → Per slot, the first passing version wins, and an unchanged failure falls back to the template only for that slot.
- **Stored fields grow.** → Bounded by limits: at most 5 steps of 140 characters per session.

## Migration Plan

- **Data:** no migration. The new session fields default to empty in the model schema and in `toSession`, and older clients ignore them.
- **Deploy:** rebuild the llmon stack, then run the smoke and eval scripts in `llmon-api` against the configured model and record the summary in this design.
- **Rollback:** redeploying the previous image ignores the extra stored fields.

## Measured with the configured model

`planEval` on 28 November 2026 against `Qwen/Qwen3-14B-AWQ` (OpenAI-compatible vLLM), 9 goals, 17 sessions:

| Measure | Result |
| --- | --- |
| Sessions passing on the first answer | 100 % |
| Sessions from the model after revision | 100 % |
| Revisions asked | 0 of 9 |
| Average time per plan | 12.1 s (6.4–20.2 s) |

First titles include:
- "Create a shared Kotlin contract for camera functionality";
- "Set up a local Kubernetes cluster using Minikube";
- "Indizes für eine Tabelle erstellen und deren Auswirkung messen".

What the checks do not catch:
- "Set up a FHIR server and explore its structure" passes, because the vague-verb check only looks at the first word;
- one German title uses a wrong imperative ("Lese" instead of "Lies").

Neither is worth an extra rule yet. With answers this clean, the revision path is exercised by the tests rather than by this model. Latency stayed well under the 25–35 s estimated in the risks.

## Open Questions

- Whether the vague-verb list needs more German forms. Tune it from the eval output; this does not change the approach.
