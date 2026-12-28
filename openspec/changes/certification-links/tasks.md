# Tasks

## 1. Contract and server

- [ ] 1.1 Give each entry of `certifications` a name and an optional https link, share the link rule with session evidence, and read both older shapes in `storedStrategy`. Verify with unit tests for order, blanks, repeats, the limit of 5, invalid links, a link without a name and older records.
- [ ] 1.2 Update the model type and pass only names to the plan prompt and the assistant. Verify with a database test that a link is stored and read, that older shapes are read and saved in the new one, and that no link reaches a plan or assistant request.

## 2. Web

- [ ] 2.1 Add the link field and the open action to `CertificationsField`, and keep links when a suggestion is accepted. Verify in the browser: add, invalid link from another step, link without a name, reopen, 360 px.
- [ ] 2.2 Link the certifications in the plan builder; adopting a suggestion stores it without a link. Verify in the browser.
- [ ] 2.3 Add the copy in English and German, including the privacy text. Verify with the equal-keys test.

## 3. Documentation and integration

- [ ] 3.1 Describe the links in `AGENTS.md`. Verify that it matches the code.
- [ ] 3.2 Run `npm run check`, `npm test`, `npm run build` and `npm run test:database`. Verify that all pass.
