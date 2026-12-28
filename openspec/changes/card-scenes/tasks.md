# Tasks

## 1. Trial

- [ ] 1.1 Define the scene contract, the drawing limits and `normaliseScenes` in `shared`, and the prompt. Verify with unit tests: unknown shapes, values off the grid, markup in a path, limits, repeated ideas, line only, nothing usable, instructions inside a card.
- [ ] 1.2 Render drawings from data and run the prompt with the operator's model on ten cards the learner names, as one page to look at. Continue only if the learner would keep a picture for at least six of them.

## 2. Suggestions and storage

- [ ] 2.1 Store `scene` on cards; an update without it leaves it as it is. Verify with database tests: own line, drawing, invalid drawing, removal, older cards, another account.
- [ ] 2.2 Add the job `card-scene` (router, controller, service) with its attempt limit. Verify with a stub model: what is sent, up to 3 ideas, an own line, a change, no model, an unreadable answer, cancelling, another account.

## 3. Interface

- [ ] 3.1 Add the scene to the card dialog: line, suggestions, drawing an own line, changing a drawing, and the note on what is sent. Verify in the browser: line only, own idea, choose and reword, change, before the first save, no model, failure, 360 px, both themes, keyboard.
- [ ] 3.2 Show the scene in lists and the quiz, with the hint. Verify: not on the page before it is asked for, each hidden side, motion off, contrast over the aurora.

## 4. Texts and checks

- [ ] 4.1 Update EN/DE copy, the privacy text, the assistant's Materials description, `AGENTS.md` and `README.md`.
- [ ] 4.2 Run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
