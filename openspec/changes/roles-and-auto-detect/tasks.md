# Tasks

## 1. Shared contracts and rules

- [x] 1.1 In `shared/src/skills.ts`:
  - add `milestones` (`{id, text, done, doneAt}[]`, ≤ `SKILL_LIMITS.milestones` = 8, text ≤ 120; input items may omit `id`). It is optional on input and omitted keeps the stored value, defaulting to `[]` on `skillSchema`;
  - add `"role"` to `SKILL_SOURCE_KINDS` and `roleId` to `skillSourceSchema`;
  - add `skillDetailsRequestSchema`, `skillDetailsSchema` and `skillDetailsJobSchema`.

  Verify that `shared/tests/skills.test.ts` covers: a skill without milestones parses to `[]`, a ninth milestone is refused, and a `role` source parses.
- [x] 1.2 Create `shared/src/roles.ts` with:
  - `ROLE_LIMITS` (roles 50, requirements 40, draft 15, texts 5, text 12,000, briefs 5, focus 300);
  - `ROLE_RELATIONS` (`current`, `target`; default `current`), `ROLE_ORIGINS`, `roleRequirementSchema` (input with optional `replaces` id), `roleSchema`, `roleDraftRequestSchema`, `roleDraftSchema`, `roleJobSchema`;
  - `roleSaveSchema`, where each requirement has `choice: link | new | skip` and `raiseTarget`.

  Export them from `index.ts`. Verify with `shared/tests/roles.test.ts`: an empty draft request (no name) is refused, more than 5 texts are refused, and a text over 12,000 characters is refused.
- [x] 1.3 Add `roleCoverage(role, skills)` (including `ready` for a target role with every must-have met), `groupRoles(roles)` by `ROLE_RELATIONS` order, `mergeRoleSources(sources)` (⌈n/2⌉ must-have rule, source counts, ordering, cap 15, default targets) and `linkRequirements(draft, skills)` (exact name or alias, one requirement per skill) to `roles.ts`. Verify that `roles.test.ts` covers the spec scenarios:
  - "2 of 4 must-haves / 1 of 1", and Ready for a fully covered target role;
  - grouping keeps relation order and leaves out empty groups;
  - a deferred or deleted skill counts as open;
  - Kafka 2-of-3 mandatory becomes a must-have named by 3;
  - default targets Independent and Practising;
  - the K8s alias links to Kubernetes.
- [x] 1.4 Add the role and skill-details calls to `LlmonApi` (`roles`, `role`, `saveRole`, `updateRole`, `removeRole`, `draftRole`, `roleJob`, `cancelRoleJob`, `skillDetails`, `skillDetailsJob`, `cancelSkillDetailsJob`). Verify that `npm run check` passes for shared.

## 2. Server: roles

- [x] 2.1 Create `server/src/models/role.model.ts` (`LlmonRole`, unique index on `(ownerId, key)`), and add it to `OWNED_COLLECTIONS`. Add `milestones` to `skill.model.ts` and map it in `skills.repository.ts`. The skills service gives new milestones ids, matches updates by id, and sets or clears `doneAt` from the request's `today`. Verify that `server/tests/owned.test.ts` passes, that an old skill record reads with `milestones: []`, and with integration cases that a reorder and edit keeps the id and `doneAt`, and that unticking clears `doneAt`.
- [x] 2.2 Create `roles.repository.ts` (`list`, `find` via `ownedRecord`, `create`, `update`, `remove`, `unlinkSkill`). Call `unlinkSkill` from `removeDependents` in `skills.service.ts` (single and bulk delete). Verify with an integration case in `server/tests/api.integration.ts`: deleting a linked skill leaves the requirement with `skillId: null`.
- [x] 2.3 Create `roles.service.ts`, `roles.controller.ts` and `roles.routes.ts` (`GET/POST /roles`, `GET/PUT/DELETE /roles/:id`) and mount them after the session check. The save follows design §4:
  - owned skill ids only, otherwise the whole request is refused;
  - new skills are Learning with a `role` source, and an existing name becomes a link;
  - `raiseTarget` raises only upward;
  - duplicate names give `409 duplicate`;
  - `relation` defaults to `current` and can be changed;
  - an edited requirement with `replaces` swaps in place, keeping link, flag and target;
  - skipped requirements are dropped.

  Verify with integration cases: create, edit, switch relation, rename a requirement (one requirement remains, with its link), delete (skills remain), a duplicate name, a foreign account's role or skill id reads as not found, new-skill creation, and raise target. Also check that no router or controller imports a repository.
- [x] 2.4 Create `role.prompt.ts` (knowledge schema and instructions, with `fenced` name, seniority and focus) and `link.prompt.ts` (numbered labels, `normaliseLinks` keeps only known labels). Add cases to `server/tests/prompts.test.ts`:
  - the normaliser drops unknown categories, invalid targets and empty skills, and caps at 15;
  - a link to an unknown label is dropped;
  - fenced text contains the injected instruction only as data.
- [x] 2.5 Add `roles/draft.service.ts`: the `modelJobs` job `role` with steps gather, merge and link, as in design §3. Texts reuse `extractionMessages`/`normaliseExtraction`. An unanalysed brief gives `400 brief_not_analysed`. It has `RateLimiter(20, 1h)`, answers `model_unavailable` without a model, and never stores the draft. Add `POST /roles/drafts`, `GET/DELETE /roles/drafts/:jobId` (route → controller → service). Verify with `server/tests/modelJobs.test.ts`-style cases using a stub provider:
  - a knowledge draft;
  - a three-text merge;
  - a brief source without an extra model call;
  - an unreadable answer gives a failed job and no records;
  - cancel.

## 3. Server: skill details and plan context

- [x] 3.1 Add `skills/details.prompt.ts` (schema, instructions, `normaliseSkillDetails`) and a `skill-details` job in `skills/details.service.ts` with `POST /skills/details` and `GET/DELETE /skills/details/:jobId`, using `RateLimiter(30, 1h)`. Verify with prompt tests (clipping, own-name alias dropped, ≤ 8 milestones, certification ≤ 120) and a stub-provider job test.
- [x] 3.2 Pass open milestones in `planContext` (`plans.service.ts`) and render them as `fenced("open_milestones", …)` in `plan.prompt.ts`, with the milestone rule, only when there are open milestones. Verify with a case in `server/tests/planGenerate.test.ts` (only open milestones, in order), and run `server/src/scripts/planEval.ts` against the configured model to check that quality did not drop.

## 4. Web

- [x] 4.1 Add milestones (add, edit, reorder, tick, remove) and "Suggest details" to `SkillDialog`. Suggest details follows the job with `useModelJob`, shows a per-part Accept panel with the amber "Suggested by llmon – please check" chip, and is disabled with an explanation without a model. Add EN/DE copy. Verify that the locale key test passes, and check in the browser: accept milestones only, keep the outcome, and nothing is saved before Save.
- [x] 4.2 Add the Roles section to `SkillsPage`: the groups "Your roles" and "Aiming for" from `groupRoles`, each role with coverage from `roleCoverage` (and "Ready" for a covered target role), "Add role" and an empty state. Add EN/DE copy for each relation. Style it in `app.css` with role tokens only (`--secondary` progress, `--positive` met). Verify in the browser (dark, light, phone width) with no horizontal scroll.
- [x] 4.3 Build `RoleDialog`:
  - name, relation (current or target, default current), seniority and focus;
  - the sources panel (up to 5 pasted texts, and a brief picker listing analysed briefs);
  - "Draft requirements" with job progress and cancel;
  - the review list (choice, target, raise target, origin chip and "named by n of m");
  - manual add and edit (an edit sends `replaces`), delete role with a confirmation saying that skills stay.

  It refreshes `LearningProvider` after saving. Verify in the browser:
  - knowledge draft, then review, then save creates the role and the new skills;
  - closing without saving adds nothing;
  - without a model, the dialog still builds a role by hand.
- [x] 4.4 Update `copy.legal` (privacy text: roles and milestones are stored, and pasted texts go to the configured model and are not stored) and the skill `removeConfirm` texts (the skill is unlinked from roles), in EN and DE. Verify that the locale test passes and that the privacy page shows the new sentences.

## 5. Docs and integration

- [x] 5.1 Update `AGENTS.md`:
  - Structure: the `roles/` feature;
  - Accounts and data: `LlmonRole` in the `OWNED_COLLECTIONS` list;
  - Language model: role drafting rules (current or target roles, coverage, knowledge or sources, merge and default targets in `shared/src/roles.ts`, requirement ids kept on edit, links only to the learner's own skills, drafts never stored, no web search or fetching), skill details and milestones in plan context.

  Also update `README.md` (Status and the Skills row). Verify that Prettier passes.
- [x] 5.2 Run the full verification: `npm run check`, `npm test`, `npm run build`, `npm run test:database` (throwaway `llmon_test_*` database) and `npm run verify:infrastructure`. All must pass.

## Workflow follow-up

- Re-record the landing tour if the Skills page screens it shows have changed.
- Deploy `api`, then `web`, and check `/skills` live.
- Archive the change with `/opsx:archive` once it's reviewed.
