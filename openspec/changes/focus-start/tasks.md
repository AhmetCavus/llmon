# Tasks

- [x] 1.1 Add the shared rules: source `focus`, overlap, planned time, the start time, addresses and the request. Verify with unit tests, including midnight and both sides of an overlap.
- [x] 1.2 Add `POST /sessions/focus` and apply the plan rules. Verify with database tests: recorded and linked, foreign ids left out, foreign skill, no goal, limits, overlap when completing a planned session, reopening refused, Progress, plan context.
- [x] 1.3 Add the free focus to the Focus screen with its finish step and the way back. Verify in the browser: start, reload, leave and continue, reset, too short, not counted, failed recording, planned sessions as before.
- [x] 1.4 Add the start dialog and every way in. Verify in the browser: `F`, side menu, phone, Dashboard, skill dialog with and without a problem, no goal, 360 px, German, both themes.
- [x] 1.5 Update EN/DE copy, storage and privacy texts, `AGENTS.md` and `README.md`, and run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
