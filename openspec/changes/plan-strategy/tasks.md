# Tasks

## 1. Shared contracts and rules

- [ ] 1.1 Add the strategic goal to `shared/src/skills.ts` (D1):
  - `SKILL_STRATEGY_KINDS` (`certification | project | requirement | level`) and `skillStrategySchema` (`kind`, `certification` up to 120, `description` up to 300, `targetDate` a calendar date or `""`);
  - optional `strategy` on `skillInputSchema` (undefined keeps, null removes);
  - `strategy` (nullable) on `skillSchema`.

  Verify with tests: old skill JSON without the field parses as `null`, and too-long text or a malformed date is refused.
- [ ] 1.2 Extend `shared/src/plans.ts` (D2, D4):
  - `weeksLeft(targetDate, today)`;
  - `weekGoal` and `suggestedCertification` on `planPreviewSchema`;
  - `revision` (`feedback` 1–500, previous `sessions` wording, `weekGoal`) on `planPreviewInputSchema`;
  - `readPlanAnswer` and `mergePlanAnswers` carry `weekGoal` and `certification` through;
  - `pickWeekGoal(aim, modelGoal, template)` and `pickCertification(strategy, suggestion)`;
  - `templateWording` gives a template week goal.

  Verify with tests: the aim wins; a long or empty model goal falls back to the template; the certification is kept only for an unnamed certification goal; `weeksLeft` handles none, past, today and 10 weeks.
- [ ] 1.3 Add `revise_plan` to `shared/src/assistant.ts` (D5): the service, the action with `feedback`, and `plan` on `assistantContextSchema` (bounded).
- [ ] 1.4 EN/DE copy:
  - the skill dialog's strategic goal fields, kinds and tag;
  - the builder's strategic goal line, week goal, certification suggestion ("Use as target"), "Change the plan" field, "Revising the plan …" and the revision error;
  - the assistant's question ("Does this plan fit? …") and the `revise_plan` confirmation;
  - the privacy and cookie texts (strategic goal stored, feedback sent to the model and not stored).

  Verify that the locale key test passes.

## 2. Server

- [ ] 2.1 Store `strategy` on skills: the `Mixed` field defaulting to `null` in `skill.model.ts`, `toSkill` reading a missing field as `null`, and `skills.service.update` keeping the stored strategy when the input omits it. Verify with the database test: set, keep on a whole save without `strategy`, keep on bulk status, remove with `null`.
- [ ] 2.2 Extend `plan.prompt.ts`:
  - the `strategy` section with pacing;
  - `weekGoal` and `certification` in `PLAN_SCHEMA`;
  - the `current_plan` and `learner_feedback` sections with the revision rule (D2, D4);
  - fence everything the learner wrote.

  Verify with prompt tests: the strategy and the weeks left appear, the suggestion rule appears only for an unnamed certification, and the feedback and current plan are fenced.
- [ ] 2.3 Extend `generatePlan` and `plans.service.preview`:
  - pass the strategy and the revision;
  - with a revision but no model, answer `409 model_unavailable`;
  - compose `weekGoal` and `suggestedCertification` into the preview.

  Verify with the fake-provider test (the revision keeps the durations and goes through the quality gate) and the database test (a revision with feedback returns a new preview, and the feedback is stored in no collection).
- [ ] 2.4 Assistant:
  - `buildContext` adds the `plan` section when `revise_plan` is offered and `context.plan` is present;
  - the prompt line for `revise_plan`, including that the time budget can't change;
  - `normaliseAnswer` keeps `revise_plan` only when offered and the feedback is non-empty.

  Verify with normalise and prompt tests.
- [ ] 2.5 `planEval`: add two fixtures with a strategy (a named certification with a date, an unnamed certification) and one revision fixture with feedback. Print the week goal and the suggested certification.

## 3. Web

- [ ] 3.1 `SkillDialog`: the strategic goal fields (kind with "none", certification for the certification kind, description, target date), and the tag on the Skills page.
- [ ] 3.2 `lib/assistant.tsx`:
  - the registration stack (D6);
  - `ask(question)` (D8);
  - the dock host (D7).

  `Dialog` gets the `assistant` prop, and `LlmonDock` renders through a portal into the host. In the dock field, Esc closes the conversation, not the dialog.
- [ ] 3.3 `PlanBuilderDialog`:
  - the strategic goal line and week goal;
  - the suggested certification with "Use as target" (D3);
  - the revision state over the old preview, with cancel (D9);
  - the "Change the plan" field;
  - `useAssistantPage` with `revise_plan` while a preview is shown and not busy, and the `plan` context;
  - `ask` after each preview.
- [ ] 3.4 Browser check with a stub model:
  - an outside click keeps the builder open;
  - the assistant opens inside the builder with the question;
  - feedback through the dock revises the preview and keeps the durations;
  - "Change the plan" works without the dock;
  - adopting the certification stores it;
  - closing the builder restores the page's services;
  - dark and German modes, phone width, no console errors.

## 4. Docs and verification

- [ ] 4.1 Update `AGENTS.md` (strategic goal, revision, dock in dialogs, service stack) and the README.
- [ ] 4.2 Run the type check, `npm test`, the build, `npm run test:database`, `verify:infrastructure`, Prettier and `openspec validate --strict`. Rebuild the stack, run the smoke and eval scripts in `llmon-api`, and record the results in `design.md`.
