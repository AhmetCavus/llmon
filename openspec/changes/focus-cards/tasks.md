# Tasks

## 1. Rules and server

- [ ] 1.1 Add `shared/src/cards.ts`: contracts, limits, paste parsing, the schedule and the quiz round. Verify with unit tests for every row of the schedule, separators, a missed card returning, mixed sides and the result.
- [ ] 1.2 Add the `LlmonCard` model (in `OWNED_COLLECTIONS`) and the layered `cards/` feature, and unlink cards when a session, skill or experience entry is deleted. Verify with a database test: create several, limits, edit, review, foreign links and records, deletions, account deletion.

## 2. Web

- [ ] 2.1 Add the cards panel to Focus with fast entry, paste, edit and delete. Verify in the browser, also closing with a complete and an incomplete card.
- [ ] 2.2 Add the quiz with its setup, cards, answers and result, and use it in Focus. Verify in the browser by pointer and keyboard, with each side hidden, a missed card and a failed request, and that the hidden side is not on the page.
- [ ] 2.3 Add the Cards page to Materials with filter, due count, dialog and quiz. Verify in the browser at 1280 px and 360 px, in both themes.
- [ ] 2.4 Add the copy in English and German, including the privacy text. Verify with the equal-keys test.

## 3. Documentation and integration

- [ ] 3.1 Update `AGENTS.md` and `README.md`. Verify that they match the code.
- [ ] 3.2 Run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
