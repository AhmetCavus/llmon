# Tasks

## 1. Rules and contract

- [x] 1.1 Add the contract and limits in `shared/src/skillDocs.ts` (label, text, entries per skill and per learner). Verify with tests in `shared/tests/skillDocs.test.ts`: required fields, limits, and text kept unchanged.
- [x] 1.2 Add `passagesOf` (with stable passage keys), `searchDocs` and `docsOutline`. Verify with unit tests: headings, long paragraphs and code blocks; English and German questions; word beginnings; label and heading weight; boosted skill; previous message; skill name alone does not match; no match; limits; keys that stay the same for unchanged passages when another part of the entry is edited; and the time for 100 full entries.

## 2. Storage and API

- [x] 2.1 Add the `LlmonSkillDoc` model, its index, repository, service, controller and routes, the body limit, the `OWNED_COLLECTIONS` entry and the API client methods. Verify in `server/tests/api.integration.ts`: create, list, update, delete, both entry limits, a 20,000-character text with umlauts, and another account's skill and entry not found; `owned.test.ts` passes.
- [x] 2.2 Remove entries with their skill, single and bulk, and with the account. Verify in the integration test that nothing is left.

- [x] 2.3 Add `findPassages` in `server/src/skills/docs.retrieval.ts` with a replaceable, asynchronous ranker, and word search as the default. Verify with a unit test that a stand-in ranker gets the learner's full question and the passages with their keys, and that its order and the limits decide the result.

## 3. Skill dialog

- [x] 3.1 Build `SkillDocsField` with EN and DE copy and styles. Verify that `npm run check` and the locale key test pass.
- [x] 3.2 Load and save entries in `SkillDialog`, and mention documentation in the delete confirmation. Verify in the browser against a throwaway `llmon_test_*` database: add with a new skill, edit, remove, cancel, too long, one failing entry followed by a successful Save; light, dark and phone width.

## 4. Assistant

- [x] 4.1 Through `findPassages`, add the `<documentation>` and `<documentation_index>` sections and the prompt rules. Verify in `server/tests/prompts.test.ts` and the integration test: the fitting passage is sent, a follow-up still finds it, an unrelated question sends none, tags in a text are neutralised, and nothing comes from another account.

## 5. Details and plans

- [x] 5.1 Send the outline from `SkillDetailsPanel` and add it to the details prompt only when there is one. Verify with prompt tests that a request without it is unchanged, and in the browser that unsaved entries count.
- [x] 5.2 Pass fitting passages from `findPassages` to the plan prompt for previews and revisions. Verify with prompt tests: passages and rule present, limits kept, and unchanged messages without documentation.
- [x] 5.3 Add an English and a German `planEval` fixture with documentation. Run `planEval` before and after with the configured model and record passes, revisions and fallbacks in `design.md`. If no model is reachable, leave this task open and report it.

## 6. Privacy and documentation

- [x] 6.1 Update the privacy text in EN and DE for storage, plans, details and the assistant. Verify it against the code from groups 2, 4 and 5.
- [x] 6.2 Describe skill documentation in `AGENTS.md`: the collection, limits, search rules, `findPassages` as the only way to search and the place to add embeddings, who gets passages, and how it differs from materials and skill details. Verify that the names and paths in the text exist.

## 7. Integration checks

- [x] 7.1 Run `npm run check`, `npm test`, `npm run build` and `npm run test:database`; all pass.
- [x] 7.2 In the browser with the stub model, add documentation, ask about it from the Dashboard, ask a follow-up and build a plan. Verify from the stub's recorded requests that the right passages are sent.
- [x] 7.3 With the configured model, ask one question the documentation answers and one it does not. Verify that the first reply names the entry and the second says it is not covered. If no model is reachable, leave this task open and report it.
