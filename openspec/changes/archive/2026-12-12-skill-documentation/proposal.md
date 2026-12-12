# Proposal

## Why

A skill in llmon says what the learner wants to reach, but holds no knowledge about the skill itself. A learner with a guide, a cheat sheet or API notes cannot keep them with the skill, and the assistant can only answer from levels, goals and plans, not from what the learner is studying.

## What Changes

- The skill dialog gets a **Documentation** section. An entry has a label ("expect/actual", "Gradle setup") and content: pasted text or Markdown of up to 20,000 characters, up to 20 entries per skill. Entries can be added, edited and removed while creating or editing a skill.
- The assistant looks things up in this documentation on every page. llmon finds the passages that fit the question with a word search, sends only those, and the reply names the entry it used.
- The plan builder sends the passages of the goal's documentation that fit the plan, so sessions can build on it.
- "Suggest details" sends the documentation's outline (labels and headings), so that milestones can follow its structure.
- Without documentation, plan and details requests stay as they are today.
- Deleting a skill deletes its documentation. The privacy page names the new data and where it is sent.
- The search sits behind one interface that is ready for embeddings: they can be added later without changing the stored documentation or the features that use it.

Out of scope: embeddings themselves (planned with learning material), file upload, fetching links, documentation on roles or projects, and lessons or quizzes made from it. Materials (the learner's notes) stay separate and still never reach the model.

## Capabilities

### New Capabilities

- `skill-documentation`: reference text the learner keeps with a skill, and how the assistant finds and uses passages from it.

### Modified Capabilities

- `skill-profile`: a details suggestion may also send the documentation's outline.
- `education-plan`: a plan request also carries fitting passages of the goal's documentation.

## Impact

- **Shared**: new `skillDocs.ts` (contract, limits, passages, search, outline), API client methods, details request, EN/DE copy including the privacy text.
- **Server**: new `LlmonSkillDoc` collection, listed in `OWNED_COLLECTIONS`; routes under `/skills/:id/docs` with their own body limit; assistant, plan and details prompts; plan evaluation fixtures.
- **Web**: a documentation editor in the skill dialog.
- **API**: additions only. No new dependency and no extra model.
- **Docs**: `AGENTS.md`.
