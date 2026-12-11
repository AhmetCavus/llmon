# Proposal

## Why

Learners can only add skills one at a time, and they have to know what each skill involves. They often think in roles instead, both the role they hold ("I am a Backend Developer") and one they may aim for ("I want to become a Platform Engineer"). Nothing in llmon says which skills a role needs or how well the learner covers it. We want llmon to suggest those requirements, for a whole role or for one skill, without going online. It uses what the model already knows and text the learner pastes or has already given as project briefs.

## What Changes

- **Roles.** A role is a named group of requirements, either a role the learner holds now (current) or one they aim for (target). The kinds form a list that can grow, for example with past roles later. Nobody has to have a target role. Each requirement names a skill, a category, a target level and whether it is a must-have or nice to have. It links to one of the learner's skills or is left unlinked. A learner can have several roles, and one skill can serve several roles. A requirement keeps its id when the learner edits it, so later features can refer to it. Roles can be built and edited by hand, so they work without a model.
- **Coverage worked out in code.** For each role, a function in `shared` counts the must-have and nice-to-have requirements whose linked skill has reached the target level. Unlinked requirements count as open. The model never states coverage.
- **Detecting a role's requirements.** The model suggests a draft of up to 15 requirements from:
  - (A) its own knowledge of the role, with an optional seniority and focus;
  - (B) up to five pasted texts, such as job ads, and/or the learner's existing project briefs.
  When sources are given, code merges them: a requirement that is a must-have in at least half of the sources becomes a must-have.
- **Linking to existing skills.** Code links a drafted requirement to an existing skill when its name or an alias is an exact match. For the rest, the model may say "this is probably your skill X", but only by naming one of the learner's own skills, which code checks. In the review the learner chooses for each requirement: use an existing skill, add a new learning goal, or skip. If the role asks for a higher target than the linked skill has, the review offers to raise it. It never raises it on its own.
- **Detecting a skill's details.** The skill dialog gets a "Suggest details" action. The model suggests an outcome, aliases, up to 8 milestones and, where it fits, a certification goal. The learner accepts each part in the dialog before anything is saved.
- **Milestones on a skill.** A skill gets an optional checklist of up to 8 milestones that the learner can tick. Each milestone has a stable id and the date it was done, so lessons and readiness checks can refer to it later. Open milestones become part of the context the plan builder gives the model.
- **Model suggestions are marked.** Requirements from the model's own knowledge are labelled "Suggested by llmon – please check". Nothing a model suggests is saved until the learner accepts it, and drafts live only in the background task's result.
- **No internet.** No web search and no link fetching. Pasted texts are read but not stored.
- **Skills page** gets a Roles section with two groups, "Your roles" (current) and "Aiming for" (target), each hidden when empty. Each role shows its coverage and opens the role dialog. Skills added from a role carry the role as their source.
- **Privacy text** says that llmon stores roles and milestones, and that pasted texts are sent to the configured model but not stored.

## Capabilities

### New Capabilities

- `skill-roles`: current and target roles as groups of skill requirements, their coverage, drafting them from the model's knowledge or from pasted texts and briefs, linking to existing skills, and the review before saving.

### Modified Capabilities

- `skill-profile`: skill records gain milestones and the role source; the skill dialog can suggest details; the Skills page shows roles.
- `education-plan`: the plan builder gives the model the goal's open milestones as context.

## Impact

- **shared:**
  - a new `roles.ts` with contracts, limits, `roleCoverage`, `mergeRoleSources`, `linkRequirements` and the draft and review schemas, with tests;
  - `skills.ts`: `milestones`, source kind `role` with `roleId`, and a skill-details suggestion schema;
  - `LlmonApi`: role and detection calls;
  - EN/DE copy, including legal privacy.
- **server:**
  - a new `roles/` feature (routes → controller → service → repository) with `role.prompt.ts` (drafting from knowledge), reuse of the brief extraction prompt for pasted texts, and `link.prompt.ts` (suggestions to link to existing skills);
  - a new `LlmonRole` model, added to `OWNED_COLLECTIONS`;
  - a skill-details job in `skills/`, with `details.prompt.ts`;
  - all model work runs on `modelJobs` with rate limits.
- **web:** a Roles section on `SkillsPage`, a `RoleDialog` with a requirements editor, detection and review, "Suggest details" and milestones in `SkillDialog`, and role styles in `app.css`.
- **Out of scope:** web search or fetching links, plans per role, role coverage on the Dashboard or Progress, suggesting a current role from the learner's ongoing experience, either-or requirements, coverage history, assistant actions for roles, and admin totals for roles.
