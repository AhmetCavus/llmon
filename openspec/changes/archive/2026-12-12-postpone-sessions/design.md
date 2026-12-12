## Context

Sessions store a local date and time. `update` checks the new date against the week of the learner's `today`, and `GET /sessions` answers only that week. `LearningProvider.sessions` feeds the Dashboard, Focus, the assistant and Progress rules, all meaning "this week".

## Decisions

1. **Moving, not copying.** Postponing changes only `date` and `start`. Steps, resources, materials and the id stay. This week's planned time therefore drops by the moved sessions; no "postponed" record is kept.
2. **One endpoint for one or many.** `POST /sessions/postpone` with `{today, ids}` (1 to 40 ids). It is all or nothing for the checks: an id that is not a session of the learner's current week is `not_found`, a completed one is `not_postponable`, and no room is `next_week_full`.
3. **Placement in shared code** (`postponeSlots`). First every session whose weekday and time are free next week keeps them; then the others, in time order, get the first free slot that day, else the first in the week (09:00–21:00, 30-minute grid, through `placeSessions`). Keeping first stops a displaced session from taking another one's own time.
4. **Next week is a separate list.** The provider loads `nextSessions` beside `sessions`. Adding them to `sessions` would change every figure that means this week.
5. **The dialog can move both ways.** `update` accepts dates of this and next week, and checks overlap and the week limit in the target week. This is also the undo. `done` with a next-week date is refused (`not_this_week`).

## Risks

- The writes of a bulk move are not one transaction. Each filters on `done: false`, so a session completed meanwhile stays; the answer lists what is stored.
