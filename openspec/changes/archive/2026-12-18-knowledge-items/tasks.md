# Tasks

## 1. Rules and contract

- [x] 1.1 Add `shared/src/knowledge.ts`: types, states, limits, item, save, links and move schemas. Verify with `shared/tests/knowledge.test.ts`: required fields, defaults, limits, and a note as long as a skill's outcome.
- [x] 1.2 Add `roleKnowledge`, `filterKnowledge`, `stateFromSkill` and the grouping by type. Verify with unit tests: an item reached directly and through a skill appears once, combined filters, the role filter including linked skills, and unchanged `roleCoverage` tests.
- [x] 1.3 Add `knowledge` to `PROFILE_PAGES` after `roles`. Verify with `profilePaths.test.ts` that the new address resolves and the old ones still redirect.

## 2. Storage and API

- [x] 2.1 Add the `LlmonKnowledge` model, unique index, repository, service, controller and routes, the `OWNED_COLLECTIONS` entry and API client methods. Verify in `server/tests/api.integration.ts`: create, list, update, delete, duplicate name, limit, and another account's item, skill and role not found; `owned.test.ts` passes.
- [x] 2.2 Add `PUT /knowledge/links`. Verify in the integration test: set, remove and create for a skill and for a role, an existing name is linked, a repeated request changes nothing, and one foreign id changes nothing at all.
- [x] 2.3 Unlink items when a skill (single and bulk) or role is deleted. Verify in the integration test that the items stay without the link.
- [x] 2.4 Add `from-skill` and `to-skill`. Verify in the integration test: state and note carried over, role links, an existing item reused, refusal for a past session, a resource and documentation each with nothing changed, the role requirement left open, and refusal of `to-skill` for an existing skill name or alias.

## 3. Suggestions

- [x] 3.1 Add `knowledge.prompt.ts` and the suggestion job with its hourly limit. Verify in `server/tests/prompts.test.ts`: fenced input, only the allowed data, and `normaliseKnowledge` dropping unknown types, duplicates, linked items and skill names; and in the integration test that it answers `model_unavailable` without a model.

## 4. Icons and animations

- [x] 4.1 Build `RoleIcon`, `SkillIcon` and `KnowledgeIcon` in `ConceptIcon.tsx` with their resting, selected and state looks. Verify in the browser at 16, 18, 32 and 56 px in light, dark and greyscale that the three drops and all ten skill colours can be told apart.
- [x] 4.2 Add `shared/src/iconCues.ts`. Verify with `shared/tests/iconCues.test.ts`: applied, established and ready, a link to a skill and to a role, several links giving one cue, finished before merged, nothing for removed links, deleted records or unchanged data.
- [x] 4.3 Add the idle, selected, finished and merged keyframes in `app.css`, and publish the cues from `LearningProvider`. Verify in the browser: each plays once and within its length, none on reload, and none move with reduced motion while the final state shows.
- [x] 4.4 Use `SkillIcon` in the rail in place of `GoalMark`. Verify in the browser that the selected skill keeps its look, also in the narrow-screen menu.

## 5. Interface

- [x] 5.1 Load items in `LearningProvider` and add the EN and DE copy, with the sentence that separates skill and knowledge. Verify that `npm run check` and the locale key test pass.
- [x] 5.2 Build `KnowledgeTab` with groups, filters in the address, state change in the list, empty state and tab count. Verify in the browser against a throwaway `llmon_test_*` database: filters survive a reload, `?item=` of a deleted item opens the page without an error, and five tabs work by keyboard and at 360 px.
- [x] 5.3 Build `KnowledgeDialog`, with links, duplicate and same-as-skill hints, deletion and "Make it a skill". Verify each in the browser.
- [x] 5.4 Build `KnowledgeField` and use it in the skill and role dialogs, with suggestions in the skill dialog and items through skills shown read-only in the role dialog. Verify in the browser: add with a new skill, cancel, a failing links request followed by a successful save, and accepting some suggestions with the stub model.
- [x] 5.5 Add "Move to knowledge" to the skill dialog, with its confirmation and refusal. Verify in the browser with a free skill, a skill required by a role and a skill with a session.
- [x] 5.6 Use the role and skill icons in the lists and dialogs of the Roles and Skills pages, and the picture's one explanation in the empty states. Verify in both languages and themes.

## 6. Assistant

- [x] 6.1 Add the `knowledge` page, its context lines and its copy. Verify in `server/tests/prompts.test.ts` and `assistant.test.ts`: the page gets its items and other pages do not, the page can be opened, and tags in a note are neutralised.

## 7. Privacy, documentation and tour

- [x] 7.1 Update the privacy text in EN and DE: what is stored, what a suggestion sends and what the assistant gets. Verify it against the code of groups 2, 3 and 6.
- [x] 7.2 Describe knowledge, the icons and the cue rules in `AGENTS.md`, including the model in the collection list, the five Profile pages, and where `GoalMark` is still used. Verify that the names and paths in the text exist.
- [x] 7.3 Re-record the landing tour clips that show the rail or the Profile tabs, with the sample profile and the stub model. Verify in both themes that they match the app.

## 8. Integration checks

- [x] 8.1 Run `npm run check`, `npm test`, `npm run build` and `npm run test:database`; all pass.
- [x] 8.2 In the browser, build the example: the role "Android Developer", the skill "Android Development", and MVVM, Ports & Adapters, YAGNI, Kotlin Coding Guidelines, Jetpack Compose, Koin and Hilt. Verify that the role shows all of them through the skill and that its coverage does not change.
- [x] 8.3 With the configured model, ask for suggestions for two skills, one technical and one not. Verify that the types fit and that no item is a skill the learner has. If no model is reachable, leave this task open and report it.
