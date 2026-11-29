# Design: plan-strategy

## Context

How plans work today:
- `plans.service.preview` builds a preview for one learning goal from the budget, the learner's context and the builder answers (`aim`, `style`, `setup`, never stored).
- `generatePlan` makes one model call and runs the quality checks, with at most one revision.
- The preview lives only in the browser until "Add to week" (`apply`).

How the assistant works today:
- The assistant (`web/src/lib/assistant.tsx`, `server/src/assistant/`) gets its page's services through `useAssistantPage`. One registration slot holds them: a later registration replaces an earlier one, and its cleanup clears the slot.
- Its keyboard handler ignores keys while any `dialog[open]` exists.
- `Dialog` opens with `showModal()`, so the dock, rendered by `Shell`, sits behind the modal top layer and is inert while a dialog is open.

Skills are saved whole through `PUT /skills/:id` from `skillInputSchema`. The Skills page's bulk status uses `updateMany` on `status` only.

Constraints:
- stay model-agnostic, with strict schemas and `structuredAnswer` on the `modelJobs` queue;
- keep code in charge of counts, durations and placement;
- the assistant only proposes;
- keep the router → controller → service → repository layering;
- nothing a model suggests is saved before the learner accepts it.

## Goals / Non-Goals

**Goals:**
- A stored strategic goal per learning goal that every weekly plan works toward.
- A one-sentence week goal on every plan.
- Revising a preview from free-text feedback, driven by the assistant inside the plan builder.
- The assistant usable inside a dialog.

**Non-Goals:**
- Stored multi-week roadmaps or a schedule up to the target date.
- Strategic goals spanning skills.
- Verified certification catalogues.
- Revising sessions already added to the week.

## Decisions

### 1. Strategic goal stored on the skill

`skillInputSchema` and `skillSchema` gain `strategy`, which is `null` or:
- `kind`: `certification | project | requirement | level`;
- `certification`: up to 120 characters;
- `description`: up to 300 characters;
- `targetDate`: a calendar date or `""`.

The skill model stores it as `Mixed`, defaulting to `null`, and `toSkill` reads a missing field as `null`, so no migration is needed. `SKILL_LIMITS` gains `certification` and `strategyText`.

- **Whole saves keep it.** In the input, `strategy` is optional:
  - omitted on update, the stored strategy is kept;
  - omitted on create, it is `null`;
  - `null`, it is removed.

  The skill dialog always sends it. CV and brief imports, the assistant's `add_skill`, bulk status and bulk delete leave it alone.
  - *Alternative:* `PATCH`. Rejected because skills are saved whole everywhere else.
- **Where it shows.** The Skills page shows a small tag after the goal name (for example "Certification · until 31 Mar"). The plan builder shows the full strategic goal above the budget.

### 2. Pacing and week goal

`weeksLeft(targetDate, today)` in `shared/src/plans.ts` returns:
- `null` without a date;
- `0` when the date has passed;
- otherwise `ceil(days / 7)`.

The prompt gains a fenced `strategy` section:
- the kind;
- the certification ("none named, suggest one" when the name is empty);
- the description;
- "N weeks left until <date>", "the target date has passed" or "no target date".

`PLAN_SCHEMA` gains two strings at the top level:
- **`weekGoal`**: one sentence of at most 25 words.
- **`certification`**: a suggested name and issuer, or `""`.

Code decides what is used:
- **Week goal.** When the learner gave an `aim`, the cleaned aim is the week goal and the model's `weekGoal` is ignored. Otherwise the model's goal is used when it is non-empty and passes the length check. A template plan words it from locale copy, built from the goal's outcome or name.
- **Certification.** The suggestion is kept only when the strategy kind is `certification` and no name is set. It is cleaned to one line of at most 120 characters, and kept even when it duplicates an entry in `certificates`.

`PlanPreview` gains:
- `weekGoal: string`;
- `suggestedCertification: string`, empty unless kept.

`checkPlanSession` is unchanged. A missing or long `weekGoal` does not trigger the quality revision; the template wording takes its place.

### 3. Adopting the suggested certification

The preview's "Use as target" button calls `PUT /skills/:id` with the skill's current fields and `strategy.certification` set. It goes through the same service and checks, so no new endpoint is needed. The preview stays as it is, and the next plan uses the name.

### 4. Revision with feedback: client sends the wording back

`planPreviewInputSchema` gains `revision`, which is `null` or:
- `feedback`: 1–500 characters;
- `sessions`: up to `maxSessions` entries of `{ title, outcome, steps, deliverable, doneWhen }`, the current preview's wording, validated with the draft limits;
- `weekGoal`.

- **Why the client sends it.** The preview only exists in the browser, and template previews have no job, so the client sends the wording back.
  - *Alternative:* look up the finished job's result on the server. Rejected: jobs expire, template previews have no job, and the learner's own previous plan is no more trusted than the feedback, since both are fenced.
- **Flow.** The service runs the normal preview path:
  - the same budget, so the same durations and placement;
  - the same context, now including the strategy.

  It passes `feedback` and `previous` to `generatePlan`.
- **Messages.** `planMessages` adds two fenced sections, `current_plan` (the previous wording as compact JSON) and `learner_feedback`, plus one rule: revise the current plan according to the feedback. Keep the same number of sessions and their durations, and keep what the feedback doesn't ask to change.
- **Checks.** The quality gate and its one extra revision apply as before.
- **Failure.** When the model is unavailable, a revision request answers `409 model_unavailable` instead of falling back to the template, because a template would silently drop the feedback. The builder then keeps the old preview.
- **Rate limit.** A revision is one plan attempt in `plansPerAccount`.
- **Privacy.** Feedback is never stored or logged.

### 5. Assistant service `revise_plan`

- **Shared contract** (`shared/src/assistant.ts`):
  - `ASSISTANT_SERVICES` gains `revise_plan`;
  - the action `{ kind: "revise_plan", feedback }` carries a cleaned line of at most 500 characters;
  - `assistantContextSchema` gains `plan`, which is `null` or `{ goal, weekGoal, strategy, sessions: [{ title, minutes, deliverable }] }`, bounded by the plan limits and sent by the builder only while it offers `revise_plan`.
- **Server.**
  - `buildContext` adds a fenced `plan` section when `context.plan` is present and `revise_plan` is offered.
  - The prompt describes the service: "revise the plan in <plan> when the person says what to change; feedback: their request in one or two sentences, in their words."
  - `normaliseAnswer` keeps the action only when it is offered and the feedback is non-empty.
- **Web.** The builder's handler starts the revision with that feedback. The assistant's reply confirms it.

### 6. Service stack instead of a single slot

`register` keeps an ordered list of registrations. The newest one is active, and removing a registration falls back to the previous one, re-announcing its services. `useAssistantPage` is unchanged for pages. The plan builder registers while it is open and offers only `revise_plan`, and only while a preview is shown and not busy.

Navigation stays available. Opening another page closes the builder anyway, because the route changes.

### 7. Dock hosted by a dialog

- **The hosting prop.** `Dialog` gets an `assistant` prop. While it is open, it registers its `<dialog>` element as the dock host in the assistant context.
- **The portal.** `LlmonDock` renders through `createPortal` into the host when there is one, otherwise in place. The dock is `position: fixed` and the dialog has no transform, so its position stays the same. Inside the modal it is interactive, because it is inside the top-layer element.
- **Keys.** The assistant's global keys stay off while a dialog is open; only the dock's own field and buttons work, so `/` and Space don't fire inside dialogs. In the dock field, Esc stops propagation and prevents default, so it closes the conversation rather than the dialog.
- **Dialog width.** The plan builder is `modal-wide`. On wide screens the dock sits bottom-right over the page area beside the dialog, as it does today. On phones it overlays the bottom of the dialog. The dialog adds bottom padding while the dock is expanded, so "Add to week" stays reachable.
- *Alternative:* open the builder with `show()` (non-modal) during review. Rejected: focus trapping and Esc handling would differ between dialogs.

### 8. Opening with a question

The assistant gains `ask(question)`:
- it puts an llmon-worded exchange (no model call, no history turn) into the dock;
- it expands the dock (un-tucks it) and opens the field for writing.

An exchange ending with "?" already stays visible.

The builder calls `ask` when a preview arrives:
- after the first model or template preview;
- after each revision.

It doesn't call it for a full week. The question also goes into the history as an assistant turn, so the model sees what the learner is answering. The builder skips `ask` while the learner is typing in the dock, and when the preview came from the dock's own revision the assistant has already spoken, so `ask` adds only the question.

### 9. Builder states

The preview gets a revision state:
- `JobProgress` shows "Revising the plan …" over the old preview, which stays visible and dimmed;
- "Cancel" stops the revision and keeps the old preview.

A small "Change the plan" field under the preview offers the same revision without the assistant, for learners who don't use it, and calls the same function.

## Risks / Trade-offs

- **Feedback asks for something code forbids** ("make it 5 hours"). → Durations and budget stay fixed. The assistant's prompt says it can't change the time budget and points to the minutes field. The revision still applies the rest.
- **The dock covers part of the builder on phones.** → Bottom padding while the dock is expanded; the dock can be tucked as usual.
- **The model invents a certification.** → It is shown as an unverified suggestion, stored only on adoption, and the learner can edit it in the skill dialog.
- **A larger prompt.** → The strategy section is short; the previous plan is bounded by the session limits.
- **Whole-skill saves could drop `strategy`** if a client sends without it. → The default is `null` only on create. On update the service keeps the stored strategy when the input omits it (`strategy: undefined`), so older clients don't wipe it.

## Migration Plan

- **Data:** none. A missing `strategy` reads as `null`.
- **Deploy:** rebuild the llmon stack, then run the smoke and eval scripts. The eval gains two fixtures with a strategy, one of them with an unnamed certification.
- **Rollback:** the previous image ignores the stored `strategy`.

## Measured with the configured model

`planEval` on 28 November 2026 against `Qwen/Qwen3-14B-AWQ` (OpenAI-compatible vLLM), 12 goals, 24 sessions:

| Measure | Result |
| --- | --- |
| Sessions passing on the first answer | 96 % |
| Sessions from the model after revision | 96 % |
| Revisions asked | 1 of 12 |
| Average time per plan | 21.1 s |

The three new fixtures:
- **AWS, unnamed certification, 10 weeks left.** Suggested "AWS Certified Solutions Architect - Associate (AWS)". The week goal was a realistic first step ("Set up AWS account and configure basic infrastructure using IAM and S3").
- **CKA in 3 weeks, German.** One session's text was too long in both answers, so that slot used the template wording, and this plan took 85 s. The week goal was usable but written in the third person ("Der Lernende kann …").
- **Revision from feedback** ("no Mac, drop iOS"). The revised plan dropped iOS and kept the durations; the week goal became "… implement the Android camera using a shared contract". No quality revision was needed.

The smoke script passed after the rebuild: a model plan with 4 steps per session in 12.0 s, and the assistant in 1.4 s.

## Open Questions

(none)
