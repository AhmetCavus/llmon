# Tasks

- [x] 1.1 Add the rules in `shared`: schemas, kind, check, next question, schedule, round. Verify with unit tests: limits, no correct answer, strict check, missed and open first, a pass over several questions, one question equal to today's schedule, missed then known in the same round.
- [x] 1.2 Store questions and their states on cards. Verify with database tests: create, edit keeps states, a save without questions, review of a question, unknown question, older cards, the largest card, another account.
- [x] 1.3 Add the steps and the questions to the card dialog and their number to the list. Verify in the browser: several questions and answers by keyboard, problems open their step, removal, Focus and Materials, 360 px, both themes.
- [x] 1.4 Ask questions in the quiz. Verify in the browser: one and several correct answers, open question, keyboard, nothing given away before the check, missed and repeated questions, mixed decks, leaving after the check, failed storing, 360 px, German.
- [x] 1.5 Update EN/DE copy, privacy text, `AGENTS.md` and `README.md`, and run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
