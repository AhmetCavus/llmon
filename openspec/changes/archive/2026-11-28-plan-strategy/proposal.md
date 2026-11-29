# Proposal: plan-strategy

## Why

Evaluating plan building showed three gaps:
- **Wrong plans can't be corrected.** A plan can miss what the learner needs, and the only way out is to build it again from scratch. The llmon assistant already knows the open page, yet it can't help with a plan, and it can't even be used while the plan builder is open.
- **No long-term direction.** Every week is planned on its own. There is no aim beyond the week, such as passing a certification, finishing a portfolio project or meeting a brief's requirement by a date, so weeks don't add up to anything.
- **Dialogs close by accident.** A click next to a dialog closed it and threw away a preview the learner had waited for.

## What Changes

- **Strategic goal per learning goal.** A skill can carry an optional strategic goal:
  - its kind: certification, project or portfolio piece, job or brief requirement, or reaching the target level;
  - for a certification, the certification's name (optional);
  - a short description (optional) and a target date (optional).

  It is edited in the skill dialog and stored with the skill.
- **Weekly goals serve the strategic goal.**
  - Plan requests pass the strategic goal and, with a target date, the weeks left. The model also states the week's goal: the learner's own aim when given, otherwise one it derives from the strategic goal.
  - The preview shows the week's goal and the strategic goal it serves.
  - For a certification without a name, the model suggests one. The learner can adopt it as the goal's certification with one click; nothing is stored before that.
- **Revising a preview with the assistant.**
  - When a preview is ready, the assistant opens expanded inside the plan builder and asks whether the plan fits.
  - The learner says what is wrong ("too much theory", "I have no Mac", "focus on the exam topics"), and the assistant proposes a revision. llmon then asks the model for a new preview that keeps the time budget, applies the feedback and passes the usual quality checks.
  - The learner can revise as often as they like, within the existing plan rate limit, and nothing is saved before "Add to week".
- **Assistant inside dialogs.** A dialog can host the assistant dock, so the assistant can be used while that dialog is open. The plan builder is the first. Nested pages offer their services on a stack: the dialog's services win while it is open, and the page's return when it closes.
- **Dialogs no longer close on an outside click.** Only Esc, the close button or the dialog's own actions close them. This is already implemented in `web/src/components/Dialog.tsx`.
- **Privacy text** names the strategic goal as stored data and the plan feedback as data sent to the model.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `skill-profile`: skills gain an optional strategic goal (kind, certification, description, target date).
- `education-plan`: plans are built toward the strategic goal with a stated weekly goal, suggest a certification when none is named, and a preview can be revised with the learner's feedback through the assistant.
- `workspace`: dialogs close only on Esc, the close button or their own actions.

## Impact

- **Shared:**
  - `shared/src/skills.ts`: strategic goal schema;
  - `shared/src/plans.ts`: preview input with feedback and the previous wording, preview with the weekly goal and the suggested certification, pacing helper;
  - `shared/src/assistant.ts`: a `revise_plan` service and action, and the plan in the assistant context;
  - EN/DE copy, including the legal texts.
- **Server:**
  - `models/skill.model.ts` and the skills repository;
  - `plans/plan.prompt.ts`, `plan.generate.ts` and `plans.service.ts`;
  - `assistant/` (prompt, context, normalising);
  - the evaluation script and the tests.
- **Web:**
  - `SkillDialog` (strategic goal fields);
  - `PlanBuilderDialog` (weekly goal, certification suggestion, revision state, assistant service);
  - `Dialog` (hosting the dock);
  - `lib/assistant.tsx` (service stack, opening with a question);
  - `LlmonDock` (rendered into the hosting dialog).
- **No new dependency or service.** Each revision costs one or two model calls, counted against the existing plan rate limit.
- **Out of scope:**
  - a multi-week roadmap stored per goal;
  - strategic goals that span several skills;
  - verified certification data such as exam topics or prices.
