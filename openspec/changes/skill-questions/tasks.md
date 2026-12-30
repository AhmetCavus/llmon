# Tasks

- [ ] 1.1 Add the shared rules: repetition and round for both, questions as records, cards without questions, the Materials page. Verify with unit tests: limits, no correct answer, strict check, dates, round.
- [ ] 1.2 Add `LlmonQuestion` with its routes and move stored questions. Verify with database tests: create, list by skill, edit keeps the date, review, limits, foreign skill and account, deleted skill, deleted account, moving twice and after an interruption.
- [ ] 1.3 Take questions out of cards and call the mode "Learn". Verify in the browser that learning works as before in Focus, Materials and from the Dashboard.
- [ ] 1.4 Add Q&A to Focus, the skill dialog, Materials and the Dashboard, with the quiz. Verify in the browser: adding by keyboard, problems open their step, failed storing, closing Focus with a typed question, nothing given away before the check, both kinds of questions, 360 px, German, both themes.
- [ ] 1.5 Update EN/DE copy, privacy text, `AGENTS.md` and `README.md`, and run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
