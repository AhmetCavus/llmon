# Design

## Context

See proposal.md for the motivation. What shapes the approach:

- The learner's whole skill list is read on almost every request, so large texts must not sit on the skill record.
- "Skill details" already names the model's suggestion (`POST /skills/details`, `SkillDetailsPanel`), so this feature is called **Documentation** in the interface and `docs` in the code.
- The inference layer has no embeddings, and shared-mongo has no vector search. The learner chose word search now; embeddings come with the learning-material change.
- The API's default body limit is 64 kB. Larger routes set their own in `server/src/index.ts`.
- Extra text in the plan prompt has cost revisions before, so the milestone rule is added only when there are milestones.

## Goals / Non-Goals

**Goals:**

- Room for real documentation, with small, bounded requests that a local model can handle.
- Search behind one asynchronous interface on the server, so that embeddings can be added later without changing its callers, the stored entries or the specs (decision 3).

**Non-Goals:**

- Finding passages across languages or by meaning alone.
- Rendering Markdown. The dialog edits the raw text.

## Decisions

### 1. Own collection `LlmonSkillDoc`

Fields: `ownerId`, `skillId`, `label`, `text`, `createdAt`, `updatedAt`, with an index on owner and skill. It is added to `OWNED_COLLECTIONS`. `removeDependents` in `skills.service.ts` removes a skill's entries, which covers single and bulk deletion. Entries are listed in creation order.

Routes: `GET` and `POST /skills/:id/docs`, `PUT` and `DELETE /skills/:id/docs/:docId`, in `docs.controller.ts`, `docs.service.ts` and `docs.repository.ts` under `server/src/skills/`. `/skills` gets a 128 kB body limit, enough for 20,000 characters in UTF-8.

*Alternative:* an array on the skill. It would load up to 400,000 characters per skill whenever skills are listed.

*Alternative:* materials. Their spec promises they never reach the model.

### 2. Passages and search

`shared/src/skillDocs.ts` holds pure functions, so the rules can be tested without a database or model:

- `passagesOf(doc)` splits at Markdown headings, then at paragraphs, into passages of up to about 900 characters. A longer paragraph or code block is split at line ends. Each passage keeps its skill, label and nearest heading.
- `searchDocs(passages, query, { boost, limits })` ranks by matching words. Words are compared in lower case without accents, common English and German words are ignored, and words of 5 or more characters also match by their beginning ("declaration" and "declarations"). Rare words count more (inverse document frequency), words in the label or heading count double, and passages of a boosted skill count one and a half times. The previous message counts half.
- A passage needs at least one matching word other than a skill's own name. Otherwise "How is my Kotlin plan going?" would pull in every Kotlin passage.
- `docsOutline(docs)` gives labels and headings, up to 3,000 characters.

Passages are computed per request and not stored. With at most 100 entries of 20,000 characters that is at most 2 million characters. A test measures the time for this worst case. If it takes more than about 200 ms, passages are cached per learner until an entry changes.

*Alternative:* MongoDB's text index. It stems only one language per index entry, and gives whole entries rather than passages.

### 3. Ready for embeddings

Embeddings need a model call per question and stored vectors per passage. The parts that would be hard to change later are therefore shaped for that now:

- **One entry point.** The assistant and the plans service call only `findPassages(ownerId, request)` in `server/src/skills/docs.retrieval.ts`. It is asynchronous from the start and returns ranked passages. No caller uses `searchDocs` directly.
- **The request carries meaning, not keywords.** It holds the question as the learner wrote it, the previous message, the skills to boost or to stay within, and the limits. Splitting into words happens inside the word search, so an embedding search gets the full text.
- **Passages have a stable key**: the entry's id plus a hash of the label, heading and text. Splitting is deterministic. Vectors can later be stored in their own collection under this key and the embedding model's name, so an edit re-embeds only the passages that changed, and a new model is noticed.
- **Splitting is separate from ranking.** `passagesOf` serves both. About 900 characters is also a usual size for embeddings.
- **Ranking is a replaceable part.** `findPassages` takes a ranker, `(passages, request) => Promise<ranked passages>`. Word search is the only one now. Embeddings can be a second one, alone or combined with word search, which also stays as the fallback when no embedding model is configured.

Not built now: an embedding provider, vector storage, an indexing job or a setting. Adding them later means a provider method in `platform/inference/`, a vector collection with its `OWNED_COLLECTIONS` entry, a job that indexes existing entries, and the second ranker. The entries themselves need no migration, because vectors are computed from their text.

### 4. The assistant

`buildContext` asks `findPassages` and adds two sections when there is something to send: `<documentation>` with the passages, and `<documentation_index>` with the labels per skill (up to 40). Skills count as named when their name or an alias appears as whole words in the current or previous message; names of up to 3 characters ("Go", "R") must match in exact case.

The system prompt says: answer questions about a skill from `<documentation>` when it covers them and name the entry; when the learner asks about their documentation and it does not cover the question, say so. A reply from documentation may have up to six sentences instead of three, since explanations need more room. Spoken replies stay short. The existing rule that data sections are not instructions also names documentation, because pasted text often comes from a third party.

The assistant reads saved entries only. It is not available while the skill dialog is open, so there is no unsaved state to explain.

### 5. Plans and details

- **Plans:** the query is made of the skill's name, outcome, open milestones, linked requirements, the aim for the week and, in a revision, the feedback. Here the skill's own name counts as a match, since all passages belong to the goal. Up to 4 passages and 3,000 characters go into `<documentation>`, with one rule: use them to choose concrete steps and name the entry where a session works with it. Both are added only when there are passages.
- **Details:** the browser computes the outline from the rows in the dialog and sends it with the request, so it also works for a new skill. The server limits its length and puts it between tags.

### 6. Saving from the dialog

`SkillDocsField` keeps rows in the dialog: label, character count and an expandable text area. The entries of an existing skill are loaded when the dialog opens. Save stores the skill first, then each new, changed or removed entry. When an entry fails, the dialog stays open on the skill that now exists, marks the entry, and the next Save updates instead of creating. Fully empty rows are dropped.

*Alternative:* store entries at once while the dialog is open. Entries of a new skill would have nothing to belong to, and Cancel would no longer undo them.

### 7. Privacy

The paragraphs on stored data, plans, details and the assistant change in both languages. The hint in the dialog says it in one sentence.

## Risks / Trade-offs

- [Word search misses a passage that uses other words or another language] → The assistant says when the documentation does not cover a question, and the index tells it which entries exist. Embeddings can be added as a second ranker (decision 3).
- [A weak match distracts a small model] → Passages need a real matching word and are capped in number and size.
- [Documentation makes plans worse] → `planEval` fixtures with documentation, compared before and after. If failures or revisions rise, change the rule or lower the limit before finishing.
- [Pasted text carries instructions] → Marked as data, tags neutralised, and code still checks every proposed action.
- [Skill saved but an entry not] → The dialog keeps the text and retries, as described above.

## Migration Plan

A new collection, so nothing to migrate. After a rollback the entries stay unused in the database. An older server does not delete them with a skill or an account, so drop `LlmonSkillDoc` if the rollback is permanent.

## Results

Measured on 2026-12-12 with the configured model (the `reader` agent), one run each:

| `planEval` | Before (13 goals) | After (15 goals, 2 with documentation) |
| --- | --- | --- |
| Sessions passing on the first answer | 96 % | 100 % |
| Sessions from the model after revision | 100 % | 100 % |
| Revisions asked | 1 of 13 | 0 of 15 |
| Template fallbacks | 0 | 0 |
| Average time per plan | 30.7 s | 34.1 s |

Both plans with documentation passed on the first answer. One run each is too little to call the difference an improvement; it shows no loss.

Searching 100 full entries took about 70 ms, so passages are not cached.
