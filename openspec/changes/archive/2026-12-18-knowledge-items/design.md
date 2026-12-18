# Design

## Context

See `proposal.md` for the motivation. What shapes the approach today:

- A role links skills through `requirements[].skillId` (`shared/src/roles.ts`), and `roleCoverage` is computed from them. Nothing but skills can be required.
- Materials already solve many-to-many links to skills and roles: the item holds `skillIds` and `roleIds`, and `unlinkSkill` / `unlinkRole` run on deletion.
- `removeDependents` in `skills.service.ts` deletes a skill's sessions, resources and documentation, so turning a skill into something else by deleting it can destroy learning time.
- `SkillDocsField` shows how a dialog edits dependent records and stores them after the skill.
- `GoalMark` tints the whole-fruit logo per skill. It is used in the rail and on the landing page.
- `kit-base.css` switches off all animation under reduced motion.
- `LearningProvider` holds skills and roles and refreshes them after each change.

## Goals / Non-Goals

**Goals:**

- One new record type that cannot be confused with a skill in code or interface.
- Reuse of the material link pattern and the model job pattern.
- Animation rules that can be tested without a browser.

**Non-Goals:**

- A general graph of concepts, or links between items.
- An animation library.

## Decisions

### 1. A separate collection with one type field

`LlmonKnowledge`: `ownerId`, `name`, `key` (`skillKey(name)`), `kind`, `state`, `note`, `skillIds`, `roleIds`, dates; unique on `(ownerId, key)`. Links live on the item, as for materials, so skills and roles keep their schema and no migration is needed.

- *A kind on `LlmonSkill`*: less code, but every item would carry a level, target, colour and status, and every skill query (rail, plans, matching, coverage) would need to exclude it.
- *Child skills*: one parent only, which fails for YAGNI.
- *A collection per type*: five times the interface for the same fields.

Names are unique across types, so "Compose" cannot exist as both Technology and Pattern. A name shared with a skill is allowed with a hint: "Kotlin" can fairly be both.

### 2. Roles derive, they do not require

`roleKnowledge(role, items)` in `shared/src/knowledge.ts` returns the direct items and those of the linked skills, once each, direct first. `roleCoverage` is untouched. Knowledge as a requirement was rejected: it has no level, so "met" would mean something different for each kind of requirement.

### 3. Endpoints

| Route | Purpose |
|---|---|
| `GET/POST /knowledge`, `PUT/DELETE /knowledge/:id` | items |
| `PUT /knowledge/links` | sets all items of one skill or role, creating new ones |
| `POST/GET/DELETE /knowledge/suggestions[/:jobId]` | model job `knowledge` |
| `POST /knowledge/from-skill` | Move to knowledge |
| `POST /knowledge/:id/to-skill` | Make it a skill |

`PUT /knowledge/links` takes `{ skillId | roleId, itemIds, create: [{ name, kind }] }`. The skill and role dialogs call it after their own save, as the documentation field does; if it fails, the dialog stays open with the chosen items. Every id is checked against the account before the first write, and a `create` whose name exists links the existing item, so a retry is safe. Static paths are registered before `/:id`.

### 4. Moving never goes through data loss

`from-skill` refuses with `409 skill_in_use` and the blocking parts (`sessions`, `resources`, `docs`) when any exists. The server checks this; the dialog only presents it. The item is written first and the skill removed second, through `skills.service.remove`, so the roles and brief citations are cleaned up as for any deletion. If the second step fails, both exist and a repeat finishes the move, because an existing item is reused.

Requirements in roles stay, unlinked and open, as after any skill deletion. Removing them silently would raise the role's coverage without the learner having chosen it. The item's note has the same 200-character limit as a skill's outcome, so neither direction cuts text. `to-skill` creates the skill first, for the same reason.

### 5. Suggestions

`knowledge.prompt.ts` holds the schema, the prompt and `normaliseKnowledge`, following `details.prompt.ts`: fenced input, strict schema, at most 12 results, 30 jobs per hour. Code, not the model, drops unknown types, long names, repeated names, items already linked and names of the learner's skills, and turns names of existing items into links. Only the linked items' names are sent, not notes or other items.

### 6. Icons are inline SVG

`web/src/components/learn/ConceptIcon.tsx` exports `RoleIcon`, `SkillIcon` and `KnowledgeIcon`. SVG is needed because segments, fill and pulp move separately, which the PNG mask cannot do.

- `SkillIcon` takes the `--goal-*` tokens and replaces `GoalMark` in the rail. `GoalDot` and `GoalTag` stay. The landing page keeps `GoalMark`, where the fruit stands for llmon.
- `RoleIcon` uses the kit's neutral line and surface tokens.
- `KnowledgeIcon` uses `--secondary`, and `--positive` when Applied. Lime is not used as a role colour in any of them.

### 7. Cues decide what plays

`iconCues(before, after)` in `shared/src/iconCues.ts` compares two snapshots of skills, roles and items and returns at most one cue per record: `finished` or `merged`, finished first. `LearningProvider` calls it when a refresh follows a change, never for the first load, and publishes the cues for two seconds. An icon on screen plays its cue once; one that is not on screen plays nothing later.

| Animation | Trigger | Length | Movement |
|---|---|---|---|
| idle | first appearance, 32 px and up | 1.6 s, once | lemon turns a few degrees, wedge rocks, drop bobs |
| selected | `selected` becomes true | 220 ms | small squeeze, then a ring stays |
| finished | cue | 700 ms | lemon: segments light up in turn; wedge: a shine crosses; drop: fills, then a spark |
| merged | cue | 600 ms | a drop falls into the wedge, or a wedge slides into the lemon |

Comparing snapshots was chosen over calls at each save button: a level change can make a role ready from another page, and a pure function covers every path and can be unit tested. Only `transform`, `opacity` and the fill's clip are animated, so layout does not move. Skills and roles refresh together with knowledge after a save, so that one change gives one comparison.

Reduced motion needs no extra code beyond the kit's rule, provided each resting style is the final state and no keyframe carries state.

### 8. Page and assistant

`knowledge` joins `PROFILE_PAGES` and `ASSISTANT_PAGES`. Filters live in the address as for materials (`?type=&state=&skill=&role=`), with `?item=<id>` to open one and `?add=knowledge` to add. `knowledgeLines` in `assistant.lines.ts` gives the page its context, at most 80 items, and the Roles page context stays as it is.

## Risks / Trade-offs

- [Learners still wonder whether something is a skill or knowledge] → One sentence and examples in the dialog and empty state, and moving works in both directions.
- [A moved skill leaves an open requirement in a role] → The confirmation names each role; the learner removes the requirement there.
- [A skill with one old session can never be moved] → Accepted. Learning time is worth more than tidiness; the refusal says why.
- [Five tabs on a phone] → The tab row must scroll sideways; checked at 360 px.
- [The metaphor suggests that a wedge belongs to one lemon] → No screen draws skills inside a role as ownership, and links are always listed by name.
- [Motion becomes tiring] → Nothing loops, small icons rest, and one action plays once.
- [The tour shows the old rail mark] → Re-record the affected clips.

## Migration Plan

Additive. The index is created at startup with the others. Deploy the API before the web app. After a rollback, the collection stays unused and no existing record has changed; skills that were moved stay items and return with the next deployment.
