# Design

## Context

- **Briefs already turn text into requirements.** `briefs/extraction.prompt.ts` extracts `{text, skill, mandatory, category}`. `makeRequirement` and `requirementId` give each requirement a stable id, and `findSkill`/`skillKey` match names and aliases. Brief review links requirements to skills through `exactMatches` and a judgement call whose citations `validateJudgement` checks.
- **CV import shows the "draft in a job result" pattern.** `cvImport.service.ts` starts a `modelJobs` task, the job's `result` carries the suggestions, and a separate `apply` endpoint saves only what the learner chose. Nothing is stored before then.
- **Deleting a skill** goes through `removeDependents` in `skills.service.ts`: citations, sessions and resources.
- **Skill sources** are `cv | manual | brief`, with optional `briefId` and `requirementId`.
- **Plan context** is built in `plans.service.ts` (`planContext`) and rendered in `plan.prompt.ts`.
- **No internet:** see proposal and memory decision. The server never searches and never fetches links.

## Goals / Non-Goals

**Goals:**

- Reuse the brief requirement shape, ids and matching instead of a parallel system.
- Keep every judgement the learner sees (coverage, merge, must or nice, default targets, links) in pure `shared` functions with tests.
- Keep model calls few and bounded: at most 1 + n sources + 1 calls per draft (n ≤ 5).

**Non-Goals:**

- Roles do not drive plans. Plans stay per skill.
- No role colour or `GoalMark`. Roles are not learning goals.
- No model step for re-checking coverage, no stored coverage history, no versioning of drafts, and no shared role catalog across accounts.

## Decisions

### 1. `LlmonRole` stores requirements inline

`{ ownerId, name, key, relation, description, requirements: RoleRequirement[], createdAt, updatedAt }`, where `relation` is one of `ROLE_RELATIONS` (`current | target`, default `current`) and a `RoleRequirement` is:

```
{ id, skill, text, category, mandatory, target, origin, skillId | null, sources: number }
```

- `id = requirementId(category, skill)`, as for briefs, so editing or re-drafting keeps decisions aligned. An edit sends the id it replaces (`replaces`, as `requirementInputSchema` does for briefs). The service swaps the requirement in place, keeping its link, flag and target, so a later feature that points at a requirement survives a rename.
- `origin`: `manual | knowledge | text | brief`.
- `sources`: how many sources named it (0 for manual or knowledge), for "named by 2 of 3".
- **Inline rather than a join collection,** because a role is always read whole and is small (≤ 40 requirements). The model joins `OWNED_COLLECTIONS`. Lookups use `ownedRecord`, and `key = skillKey(name)` with a unique `(ownerId, key)` index for duplicate names.
- **Alternative: a `roleIds` field on the skill.** Rejected: it can't hold a target and the must or nice flag per role, and it would need writes in two places.

### 2. Skill deletion unlinks; coverage reads live skills

- `removeDependents` gains `roles.unlinkSkill(ownerId, skillId)`, which sets `skillId: null` with `$[]`-style array filters, and the bulk delete does the same.
- `roleCoverage(role, skills)` in `shared/src/roles.ts` reads the skills that are loaded now, so coverage is never stored and can't go stale. A `skillId` that no skill matches also counts as unlinked, as a defence.

### 3. Drafting job: `kind = "role"`, up to three steps

The input is `{ name, seniority?, focus?, texts: string[≤5], briefIds: id[≤5] }`.

1. **Gather:**
   - If there are no texts and no briefs, make one knowledge call with `role.prompt.ts`. Its schema is `{requirements:[{skill,text,category,mandatory,target}]}` with a 15-item cap, and the role, seniority and focus are `fenced()`.
   - Otherwise:
     - each pasted text goes through the existing `extractionMessages`/`normaliseExtraction` (one call each, the same prompt as briefs, so fixes help both);
     - each brief contributes its stored `extraction.requirements`. A brief that was never analysed is refused up front with `400 brief_not_analysed`, instead of running extraction here.
2. **Merge (code):** `mergeRoleSources(sources)` groups by `requirementId`:
   - a requirement is a must-have if it is mandatory in at least ⌈n/2⌉ sources;
   - `sources` = the count of sources that name it;
   - the result is sorted by count, then must-haves first, then the first-seen order;
   - it keeps the top 15 and applies the default targets (Independent for a must-have, Practising for nice to have).
   Knowledge drafts keep the model's target after an `SKILL_LEVELS` check, falling back to the same defaults.
3. **Link:**
   - `linkRequirements(draft, skills)` makes exact `findSkill` matches first (deferred skills included, since linking is not evidence);
   - the leftovers, if any, go to `link.prompt.ts`, which gets the drafted skill names and the learner's skill names as numbered labels (as `profileLabels` does for briefs) and returns `{links:[{requirement, label}]}`;
   - code keeps a link only when both labels exist and the skill isn't already linked in this draft, and marks it `suggested: true`.

**Why not knowledge and sources together?** Mixing them hides where a requirement came from, which makes "please check" vague. The learner can still add manual requirements or run a knowledge draft and then edit. That is a cheap follow-up if wanted.

**Why reuse the brief extraction for texts?** Job ads and briefs have the same shape. One prompt means one set of tests and one `planEval`-style tuning path.

The job result is the `RoleDraft` (requirements plus link suggestions). The draft is never written to the database. The rate limit is `RateLimiter(20, 1h)` per account, and the step timeout is the same as for briefs.

### 4. Saving: `POST /roles` and `PUT /roles/:id` with review choices

- **What the review sends:** the role plus, per requirement, `choice: link(skillId) | new(target) | skip` and an optional `raiseTarget: boolean`.
- **What the service does:**
  - checks that every linked `skillId` is owned (refusing the whole request otherwise, as `selected()` does for bulk);
  - creates new skills through the skills repository with `status: learning`, `level: unassessed`, the role's target, and source `{kind: "role", roleId}`;
  - raises targets only where `raiseTarget` is true and the role's target is higher;
  - saves the role and touches the profile.
- **Name collisions:** a "new" skill whose name already exists becomes a link to the existing skill, using the same rule as CV import, so a stale review can't create duplicates.
- **Hand editing** uses the same endpoint with only `link`, `new` or unlinked choices, so there is one save path.
- **Alternative: separate "apply draft" and "save role" endpoints.** Rejected: they would be identical apart from the origin labels, which the client already sends.

### 5. Skill details: job `kind = "skill-details"` on the skills feature

- **The input:** `{ name, aliases, level, target }`. Only these, as `fenced()` data. No experience and no evidence.
- **The schema:** `{ outcome, aliases[], milestones[≤8], certification }`.
- **`normaliseSkillDetails`:**
  - clips everything to `SKILL_LIMITS`;
  - drops aliases equal to the name (`cleanAliases`);
  - drops empty milestones;
  - leaves certification empty unless the model gives a name of up to 120 characters.
- **Routes:** `POST /skills/details`, `GET/DELETE /skills/details/:jobId`. The skill does not need to exist yet, so the dialog can use it while adding a skill.
- **Rate limit:** `RateLimiter(30, 1h)`.
- **Saving:** the dialog applies the parts that were accepted to its form state, and the normal skill save stores them.

### 6. Milestones as `{ id, text, done, doneAt }[]` on the skill

- **Limits:** `SKILL_LIMITS.milestones = 8` and `milestoneText = 120`, defaulting to `[]`, so no migration is needed.
- **Identity:** the server gives a new milestone a random id. An update matches incoming milestones by `id`, so edits and reordering keep it. `doneAt` (the learner's local `YYYY-MM-DD`, from the browser's `today`) is set when `done` turns true and cleared when it turns false. Ids are there now so that lessons and readiness can refer to a milestone without a later migration.
- **Updates:** like `strategy`, leaving `milestones` out of an update keeps the stored ones, so the bulk status change and older clients don't wipe them.
- **Plans:** `planContext` adds `milestones: open texts`, and `plan.prompt.ts` adds a `fenced("milestones", …)` block. Prompt changes are measured with `planEval.ts`.

### 7. Web

- **Skills page:** a "Roles" section above the skill table with the groups "Your roles" (current) and "Aiming for" (target), each hidden when empty. Grouping and labels come from `ROLE_RELATIONS` and its copy, never from a two-way `if`, so a later `past` is a list and copy change. A target role with every must-have met shows "Ready". Each role is a row with a coverage meter (`--secondary` for progress, `--positive` for met) and the text "2 of 4 must-haves · 1 of 2 nice-to-haves".
- **`RoleDialog`:**
  - name, seniority and focus fields;
  - a sources panel (pasted-text tabs, up to 5, and a brief picker of analysed briefs);
  - a "Draft requirements" action that follows the job with `useModelJob`;
  - a review list that reuses `RequirementsEditor`'s parts. Each row has a choice segmented control, a target select and a "Raise target" toggle. Knowledge-origin rows and suggested links carry an amber "Suggested by llmon – please check" chip (`--amber` is for suggestions that need review).
- **`SkillDialog`:** a milestones checklist and "Suggest details", which shows a diff-style panel with per-part Accept.
- **Assistant:** no new services in this change. Pages register no role services.

## Risks / Trade-offs

- **[Knowledge drafts can be wrong or outdated (invented certifications, old tools)]** → Every knowledge item is labelled for review, nothing is saved unasked, certifications are only suggestions, and the learner can edit everything. Web search can come later as an optional source.
- **[A small local model produces vague skills ("Cloud", "Soft skills")]** → The category is kept, the 15-item cap applies, and requirements with no usable name are dropped by the normaliser. The learner skips the rest. A future `roleEval.ts` can measure this, as `planEval` does.
- **[Merging by `requirementId` misses near-duplicates ("Postgres" vs "PostgreSQL")]** → `skillKey` already handles case, spacing and punctuation. True synonyms stay separate and are visible in the review, where the learner can skip one. That is acceptable for v1.
- **[Up to 7 model calls per draft on a slow model]** → The steps report progress, the job can be cancelled, and five texts is the cap. Briefs reuse their stored extraction.
- **[Raising a target changes plans indirectly]** → It is opt-in per row, off by default, and shown with both levels.

## Migration Plan

- These are new fields with defaults and a new collection, so there is no data migration.
- Deploy `api` first: old web clients don't send `milestones` and keep them. Then deploy `web`.
- Rollback: drop the routes. `LlmonRole` records stay owned and are deleted with the account. Skill `milestones` and the `role` source are ignored by the old code (`kind: string` in the model).
