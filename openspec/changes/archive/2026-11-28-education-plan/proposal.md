# Proposal

## Why

The brief review now turns gaps into learning goals (skills with status Learning, a target level and an intended outcome), but nothing helps the learner spend time on them: the Education Plan view is still an empty state. This change makes a goal schedulable. The learner states how much time a goal gets this week, llmon proposes concrete sessions and resources, and the learner keeps their week in one place. That is the step the product promise ("a learning plan that fits your week") depends on, and the one Progress and the ellma handoff build on later.

## What Changes

- **Build a plan for a learning goal.** The learner picks a Learning skill and the minutes it gets this week. The configured model proposes session titles with what each one demonstrates, related to the goal's target level, outcome and the brief requirements behind it. Code decides the rest: session count and durations follow the budget, sessions are placed in free time slots of the current week, and the learner reviews the preview before anything is saved. Without a model, llmon offers a template plan with the same placement.
- **Resource and certificate suggestions.** The same model task suggests learning resources and, where the goal or its brief names one, professional certificates, each with provider or issuer, a link and why it helps the goal. They are shown as unverified suggestions: the learner opens the link, then accepts or dismisses each one. Only accepted ones are saved. Links are validated as https addresses but never fetched by llmon.
- **Education Plan view** as in the design kit:
  - **Week** shows the current week (Mon–Sun) with each day's sessions, the time scheduled, and the session list with a remaining count.
  - **Priorities** shows open sessions by priority, then time.
  - **Resources** shows accepted resources and certificates per goal.
  - The learner can also add a session by hand.
- **Session dialog.** The learner can edit a session's day, start time, duration and priority, mark it complete, or delete it.
- **Dashboard** adds "Planned this week", the next session ("Up next") and "This week's learning", with a link to the full plan.
- **Workspace rail** lists the learner's skill goals (Learning skills) under "Your skill goals" with "Add skill".
- **Privacy text** covers the newly stored sessions and resources, and the model reading the goal and its brief requirements.
- **Not in this change:**
  - sending sessions to ellma (handoffs);
  - learning time logged, time by skill and evidence on sessions (learning-progress);
  - moving between weeks;
  - the "Ask llmon" panel.

## Capabilities

### New Capabilities

None. The existing `education-plan` capability owns this behaviour.

### Modified Capabilities

- `education-plan`:
  - The general "Education planning" requirement is made concrete.
  - New requirements: plan building, placement in the week, the plan view, the session dialog with completion, and resource and certificate suggestions.
- `skill-profile`: "Dashboard summary" also shows the time planned this week, the next session and this week's sessions.
- `workspace`: the rail lists the learner's skill goals with "Add skill".

## Impact

- **Server:**
  - New owned collections `LlmonSession` and `LlmonResource`, both added to `OWNED_COLLECTIONS`.
  - New feature folder `plans/` (router → controller → service → repository) with a `plan.prompt.ts`.
  - A new `modelJobs` task kind `plan` with its own hourly limit.
  - Deleting a skill removes its sessions and resources.
- **Shared:**
  - Contracts, the placement and budget rules (pure, tested) and the plan answer validation in `shared/src/plans.ts`.
  - The week dates computed from the learner's local date.
  - EN and DE copy, including the legal privacy text.
- **Web:**
  - The Education Plan page (Week, Priorities, Resources), the build dialog with preview, and the session dialog.
  - New Dashboard sections and the rail's skill goals.
  - `LearningProvider` loads sessions and resources.
- **Admin:** totals only, unchanged.
- **Dependencies:** none new.
