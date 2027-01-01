# Proposal

## Why

Focus is where learning happens, but its only entrance is an icon on a session row in the Education Plan. A skill without a planned session cannot be focused on at all.

## What Changes

- "Start focus" opens a small dialog: choose a learning goal, then one of its open sessions or a free focus of 25, 45 or 60 minutes.
- It can be reached from everywhere: the side menu, the bar on phones, the key `F`, the Dashboard, each goal in the side menu and the skill dialog. "Up next" on the Dashboard opens its session in Focus directly.
- A free focus has everything Focus offers except steps and a planned result. Its timer starts at once.
- Finishing a free focus records the time spent as a completed session, unless the learner decides against it. Left unfinished, it records nothing and can be continued in the same tab. Notes, cards and questions are always kept.
- A recorded free focus never blocks the plan: it may overlap planned sessions and takes no place in the week.
- Closing or finishing Focus returns to the page it was opened from.

Out of scope: the assistant starting Focus, breaks and Pomodoro cycles, a free focus for skills that are not learning goals.

## Capabilities

### New Capabilities

- `focus-start`: the ways into Focus, the start dialog and the free focus.

### Modified Capabilities

- `education-plan`: recorded free focus beside planned sessions.
- `learning-materials`: the Focus screen returns to where it was opened.

## Impact

- **Shared, server**: a session source `focus`, `POST /sessions/focus`, the overlap and week rules.
- **Web**: Focus, Shell, Dashboard, skill dialog, session dialog, EN/DE copy, storage and privacy texts.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `skill-questions`. Deploy API and web together, because older web apps do not know the new source.
