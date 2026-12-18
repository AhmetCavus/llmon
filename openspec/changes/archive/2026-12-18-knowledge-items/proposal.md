# Proposal

## Why

llmon knows roles (the learner's position) and skills (what they can do, and how well), but has no place for what they know and apply while doing it: architectures, patterns, practices, guidelines and technologies. Today MVVM, YAGNI or Koin can only be added as skills, where each gets a level, a target and a colour it does not need and crowds out the real skills.

## What Changes

- A third concept, **Knowledge**. An item has a name, one type (Technology, Architecture, Pattern, Practice, Guideline), a state (To learn, Learning, Applied) and a short note. It has no level, target or plan.
- An item exists once and links to any number of skills and roles. A role also shows the knowledge of its linked skills. Knowledge never changes role coverage.
- A **Knowledge** page in the Profile view, after Roles, with filters by type, state, skill and role. The skill and role dialogs show and edit their knowledge.
- llmon suggests knowledge for a skill; the learner accepts each suggestion.
- **Move to knowledge** turns a skill into an item, and **Make it a skill** does the reverse. Both only when the learner asks, and never when sessions, resources or documentation would be lost.
- One picture for the three concepts: a role is a cut lemon, a skill is a wedge, knowledge is a vitamin drop. The rail's skill goals change from the whole fruit to the wedge; the whole fruit remains llmon's logo.
- Four short icon animations: **idle**, **selected**, **finished** (applied, established, ready) and **merged** (a link was made).
- The assistant can open the Knowledge page and answer from it. The privacy page names the new data.

Out of scope: knowledge in plans, CV import, role drafts and project matching; knowledge on materials; documentation attached to an item; and the role lemon as a real coverage display, which is a follow-up change.

## Capabilities

### New Capabilities

- `knowledge`: the learner's knowledge items, their links to skills and roles, suggestions, and moving between skill and knowledge.
- `profile-icons`: the icons for role, skill and knowledge, what they show, and when they move.

### Modified Capabilities

- `profile-area`: a fifth page, Knowledge, with its address, content, empty state, links, and assistant context and actions.

## Impact

- **Shared**: new `knowledge.ts` and `iconCues.ts`, `PROFILE_PAGES`, `ASSISTANT_PAGES`, API client methods, EN/DE copy including the privacy text.
- **Server**: new `LlmonKnowledge` collection, listed in `OWNED_COLLECTIONS`; a `knowledge/` feature; unlinking when a skill or role is deleted; a model job kind `knowledge`; assistant context.
- **Web**: Knowledge tab and dialog, a knowledge field in the skill and role dialogs, three SVG icons with CSS animations, the rail.
- **API**: additions only. No new dependency and no migration.
- **Docs**: `AGENTS.md`, and the landing tour where its screens change.
