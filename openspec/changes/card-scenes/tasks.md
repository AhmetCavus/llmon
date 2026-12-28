# Tasks

- [x] 1.1 Trial: run ideas and drawings for ten example cards through the assistant's agent and decide what to build.
- [x] 1.2 Store `scene` on cards. Verify with unit and database tests: line, too long, removal, a save without it, older cards.
- [x] 1.3 Add the job `card-scene` (router, controller, service) with its attempt limit. Verify with a stub model: what is sent, up to 3 ideas, unreadable and truncated answers, no model, another account's skill and job. Run the ten trial cards again.
- [x] 1.4 Add the memory line to the card dialog, lists and the quiz with its hint. Verify in the browser: own line, choose and reword, before the first save, failure, hint by keyboard, not on the page before it is asked for, 360 px, both themes.
- [x] 1.5 Update EN/DE copy, privacy text, `AGENTS.md` and `README.md`, and run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
