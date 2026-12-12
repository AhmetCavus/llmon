## Why

A session that cannot be done this week can only be deleted or left as "Not done": sessions may not leave the current week. Learners need to carry it into next week without losing its steps, resources and materials.

## What Changes

- Postpone one open session, or all open sessions of this week at once, to next week. Each keeps its weekday and time when free, otherwise it gets a free slot next week. Nothing moves when next week has no room.
- The Week tab lists next week's sessions below this week's, so a postponed session stays visible.
- The session dialog offers the days of this and next week for an open session, so a session can be postponed to a chosen day or brought back.
- A session can be completed only in its own week, not while it lies in next week.

Not included: carrying over sessions of weeks already past, planning or adding sessions directly in next week, and an assistant action for postponing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `education-plan`: postponing, next week in the Week tab, the dialog's days and rewording.
- `learning-progress`: which weeks allow changes to a session.

## Impact

- `shared`: placement rule, contract, client, EN/DE copy.
- `server/src/sessions/`: `POST /sessions/postpone`; `GET /sessions` also answers next week; `PUT /sessions/:id` accepts next week.
- `web`: Education Plan, session rows, session dialog, `LearningProvider`.
- No new stored fields, no model calls, no migration.
