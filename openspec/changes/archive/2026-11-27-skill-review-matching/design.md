# Design

## Context

See proposal.md for the motivation. Current state:

- **llmon** has the ellma-derived foundation: `server/` with `platform/` (boundary, access, `owned.ts`), only the `LlmonAccountSecurity` collection, and the four workspace views as empty states (`web/src/pages/WorkspacePage.tsx`). There is no model access, and `docker/verify.ts` currently asserts that Compose does not mention Ollama.
- **assma's LLM approach** (`../assma/server/src`), which this change adopts:
  - `platform/inference/` defines one `InferenceProvider` interface with adapters (Ollama, OpenAI-compatible, OpenAI, Claude), chosen by `LLM_*` settings in `config.ts`. Answers stream as JSON constrained to a schema (`schema.ts`). `guardRunaway` stops whitespace loops. `ModelError` codes name operator-fixable problems.
  - `platform/modelJobs.ts` is an in-memory queue that runs one model task at a time, with progress, cancel, replace-by-kind, abandonment after 10 minutes without a poll, and results kept for 30 minutes.
  - `assessment/json.ts` provides `structuredAnswer` and `closeJson`; `assessment/fence.ts` provides `fenced()` to keep third-party text as data.
  - `experience/cvImport.*` and `shared/src/cvImport.ts` split CV text into parts (12,000 characters, 800 overlap), read each part, normalise and merge the suggestions, and apply only the reviewed selection. The browser turns PDF and Word files into text (`web/src/lib/cvText.ts`, pdfjs-dist 6.4.299, mammoth 1.13.0).
  - In the multi-dimensional assessment, the model makes two calls (extract, then judge). Code validates the answers and computes every visible outcome. Corrections are keyed by stable requirement ids.
- **Models:** llmon has no built-in or preferred model. A call takes seconds on a GPU server and up to minutes on a CPU. On this host the shared `ollama` container is available for development.

## Goals / Non-Goals

**Goals:**

- Reuse assma's inference layer and job queue with minimal changes (renamed errors and imports), so fixes can flow between the apps.
- Have the model interpret text only. Matching states after validation, statuses, counts and "needs review" are computed in `shared` and unit-tested.
- Two model calls per brief (extraction, judgement) and one per CV part. Nothing runs without a learner action.

**Non-Goals:**

- No scores or percentages for briefs. llmon shows per-requirement states and review progress, not a fit score like assma's.
- No assma-style Formal, Evidence or Economic dimensions, CV design, or durations per skill.
- No automatic reassessment of all briefs when the profile changes; the review only shows that results may be outdated.
- No fetching of project links.
- No assma import; it belongs to the handoffs change.

## Decisions

### D1 Port the inference layer and job queue as they are

- **Copied files:**
  - `platform/inference/{provider,config,ollama,local,openaiChat,claude,schema}.ts` and `platform/modelJobs.ts`;
  - `structuredAnswer`, `closeJson` and `fenced` into `server/src/platform/inference/answer.ts` and `fence.ts`;
  - `scripts/inferenceSmoke.ts`.
- **Adaptation:** only renames (`AssmaError` → `LlmonError`, imports, log prefix), plus one intended difference: llmon has no default model. Without a model name the settings report it as the only problem, and the API starts with a stand-in provider that reports the model unavailable, so manual work keeps going. The settings keep assma's names:
  - without `LLM_PROVIDER`, llmon uses the Ollama server and model named in `OLLAMA_URL` / `OLLAMA_MODEL`;
  - any other self-hosted server works with `LLM_PROVIDER=local`, `LLM_LOCAL_PROTOCOL` (`ollama` or `openai-compatible`) and `LLM_BASE_URL(_DOCKER)`; hosted models work with `LLM_PROVIDER=openai` or `claude`.
- **Model choice is the operator's:** llmon works with any model configured in `.env`. The code, prompts and tests do not assume a particular model, and llmon does not depend on another app's model setup. `.env.example` explains each setting in llmon's own words, including that hosted providers receive the learner's CV and brief text.
- **Alternative:** extract a shared package used by both apps. Rejected for this change: it would be a cross-repo refactor, and Yappio-style private packaging would be needed (same reasoning as the foundation's D1).

### D2 Data model (owned collections)

```
LlmonExperience { ownerId, organization, role, start: "YYYY-MM"|null, end|null, ongoing,
                  description, skills: string[], source: "cv"|"manual", createdAt, updatedAt }
LlmonSkill      { ownerId, name, key (normalised), aliases[], level, target, status, outcome,
                  evidenceNote, experienceIds[], sources: [{ kind: "cv"|"manual"|"brief",
                  briefId?, requirementId? }], createdAt, updatedAt }
LlmonBrief      { ownerId, title, url, description, extraction: { fingerprint, at,
                  requirements: Requirement[] } | null, matching: { at, profileVersion,
                  results: { [requirementId]: MatchResult } } | null,
                  decisions: { [requirementId]: Decision }, createdAt, updatedAt }
Requirement     { id, text, skill, mandatory, category, edited }
MatchResult     { state: direct|transferable|partial|gap|unknown, cites: string[] (entry ids),
                  note, rule: "model"|"exact"|"uncited"|"undocumented" }
Decision        { kind: "confirm"|"learn"|"skip", skillId|null, at }
```

- **Levels and statuses** follow the design kit: Unassessed, New, Exploring, Practising, Independent, Advanced; Needs review, Learning, Established, Deferred.
- **Skill uniqueness:** `key` = lower-case, accents and spacing removed. A unique index on `(ownerId, key)` enforces one skill per name. Aliases are checked in the service.
- **Profile version:** a per-owner record `LlmonProfileState { ownerId, changedAt }` is updated by experience changes, CV imports and manual skill changes, but not by brief decisions (otherwise every decision would mark its own brief outdated). Each matching run records the value; when the current one is newer, or the requirements or the brief's text changed after the run, the review is marked outdated (spec: Decisions survive reassessment).
- **Account deletion:** all four collections (`LlmonExperience`, `LlmonSkill`, `LlmonBrief`, `LlmonProfileState`) are added to `OWNED_COLLECTIONS`. `owned.test.ts` already fails for a missing model.

### D3 Brief flow: two model calls, cached

| Step                 | Who          | Input → output                                                                                                                                                                                                       |
| -------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Extract requirements | model call 1 | fenced brief text → `{ requirements: [{ text, skill, mandatory, category }] }`; skipped when `fingerprint(title, description)` is unchanged                                                                          |
| Exact matches        | code         | a requirement whose `skill` or an alias equals an Established skill's key → `direct`, rule `exact`, citing that skill's experience                                                                                    |
| Judge the rest       | model call 2 | requirements (numbered) × profile labelled `E01…` (experience: organisation, role, period, 400-character description, skills) and `S01…` (skills with level) → per requirement `{ state, cites[], note }` |
| Validate             | code         | the rules in D4; labels are mapped back to ids                                                                                                                                                                       |

- **Requirement ids:** a 64-bit FNV-1a hash of `category + normalise(skill or text)` as 16 hex characters (`stableHash` in `shared/src/briefs.ts`), so the browser and the server compute the same id without a crypto dependency. The brief fingerprint uses the same hash. Learner edits keep their id unless the wording changes the normalised skill; then the decision moves with the edit. Requirements the learner adds manually get an id the same way and the flag `edited: true`, and re-extraction never removes them.
- **One job per brief action:** "Analyse" runs both calls in one queued job (`kind: "brief"`), so a second brief action replaces the first. "Reassess" skips call 1 when the fingerprint is unchanged, and reassessment only judges requirements without a decision.
- **Alternative:** one combined call. Rejected for the same reason as in assma: long combined schemas make small models drop fields or loop.

### D4 Validation rules (`shared/src/matching.ts`, pure and tested)

1. A label not in the prompt's label table is dropped from `cites`.
2. A `direct`, `transferable` or `partial` state with no remaining citation becomes `unknown` (rule `uncited`).
3. A `gap` without a citation becomes `unknown` (rule `undocumented`): missing documentation is not missing experience.
4. A missing or extra requirement number in the answer leaves that requirement `unknown`.
5. Exact matches (D3) are never overridden by the model.

`reviewState(brief, skills)` derives what the UI shows:

- each requirement's state, citations and decision;
- open versus decided requirements;
- `x of n reviewed`;
- whether the results are outdated.

`skillStatusCounts(skills)` feeds the Skills filters and the Dashboard.

### D5 Decisions write through the skill service

- **confirm:** create or update the skill (matched by key or alias) with the chosen level, status `Established`, cited experience and a `brief` source.
- **learn:** create or update the skill with the target, outcome and status `Learning`; the current level is kept or set to `Unassessed`.
- **skip:** create no skill. If an imported skill with the same key is `Needs review`, it becomes `Deferred`.

Decisions are stored on the brief by requirement id. Changing a decision updates the skill but never deletes one, because the learner may have edited it since.

### D6 CV import (`profile-import`)

- **Shared limits** (assma's values): text 80–100,000 characters, parts of 12,000 characters with 800 overlap, files up to 10 MB.
- **Per part:** one structured call → `{ experience: [{ organization, role, start, end, ongoing, description, skills[], quote }], skills: [{ name, quote }] }`, where `quote` is a short passage of the CV.
- **Merging:** normalise, then merge parts (the same position seen twice through the overlap counts once). Suggested skills are marked "already present" by key or alias against the profile.
- **Saving:** the `apply` endpoint saves only the posted selection. New skills start as `Needs review` / `Unassessed` with source `cv`. Existing skills gain the new experience ids as evidence.
- **Reading files:** the browser reads them with `pdfjs-dist` (legacy build, worker served from the same origin) and `mammoth`, like assma's `cvText.ts`. Scanned PDFs yield no text and show the "paste instead" message.

### D7 API (under `/api/llmon`, all behind `requireAccount`)

- `GET /model/status`: `{ available, model }`, with the cached availability (30 s).
- `GET|POST /experience`, `PUT|DELETE /experience/:id`.
- `POST /experience/import` (start a job), `GET|DELETE /experience/import/:jobId`, `POST /experience/import/apply`.
- `GET|POST /skills`, `PUT|DELETE /skills/:id`.
- `GET|POST /briefs`, `GET|PUT|DELETE /briefs/:id`.
- `POST /briefs/:id/analyse` (job), `GET|DELETE /briefs/jobs/:jobId`.
- `PUT /briefs/:id/requirements` (the learner's edited list).
- `PUT /briefs/:id/decisions/:requirementId`.

Every lookup uses `ownedRecord`. Job ids are UUIDs checked against the owner (`modelJobs` already does this). Limits: 20 imports and 30 brief analyses per account per hour (`RateLimiter`).

Each feature is layered router → controller → service → repository. Routers only map paths to controller functions. Controllers read the request (session account, params, body) and call services. Services hold the rules and call repositories, and only repositories touch models. This applies to the foundation's `account/` and `admin/` features too: admin queries live in `admin.repository.ts`, account removal in `account.repository.ts`, the profile change time in `profile/profileState.repository.ts`, and the model status in `model.service.ts`. ellma and assma have no controller layer, so this is an intended difference from them.

### D8 Web

- **Skills page:** follows `docs/prototype/education.js` `renderSkills`:
  - filter tabs and the register table (`edu-register` styles from `kit-education.css`, copied unchanged like the other kit files);
  - the review line, and add/edit/review dialogs;
  - "Import skills" opens the CV import dialog with two choices: paste text, or choose a PDF or Word file. The prototype's "Sync from assma" waits for the handoffs change.
- **Brief review page** (`/skills/briefs/:id`):
  - the brief text on one side;
  - per requirement, the state tag (direct = mint, transferable or partial = lime tint, gap or unknown = amber), the cited entries with their passages, the note, and the three decision buttons;
  - an "outdated — reassess" line when needed.
- **Dashboard:** design kit `dash-card`s for "Skills to review" and the briefs list, plus "Add project brief" (the prototype's modal). Session cards stay empty until education-plan.
- **Job progress:**
  - a `useModelJob(start, poll)` hook polls every 2 s while the tab is visible and every 10 s while hidden, and cancels on unmount only when the learner leaves the dialog;
  - texts show the queue position and part x of n.
- **Routing:** `/skills/briefs/:id` is added to the signed-in paths; the rail keeps the four views.

### D9 Operations

- **Compose:** passes `LLM_*`, `OLLAMA_URL: ${OLLAMA_URL_DOCKER:-http://ollama:11434}` and `OLLAMA_MODEL` to `llmon-api`, as in assma's Compose file. `setup-environment.mjs` writes an empty `LLM_PROVIDER` and the shared Ollama address, and keeps whatever model the operator has already set. `verify.ts` replaces the "no Ollama" assertion with checks for these settings.
- **Health:** `yappai.host.yaml` gains the Ollama health check (like ellma's). The admin overview's `system` shows the model id and whether it is reachable.
- **Legal texts:**
  - privacy: a model-processing section (self-hosted by default; with an external provider configured, the operator must say so) and the new stored data (experience, skills, briefs, decisions);
  - terms: suggestions can be wrong and the learner decides.

## Risks / Trade-offs

- **Slow model:** a brief analysis can take minutes on a small CPU model. → Background jobs with queue position and progress; extraction caching; reassessment only judges undecided requirements. Operators can configure a faster model in `.env`.
- **Measured (2026-11-27, development model `qwen3.5:4b` on the shared CPU Ollama, chosen only for this check):** the smoke test streamed the sample extraction in about 25 s (first fragment after 14 s). A full brief analysis of the docs scenario (both calls, two experience entries) took about 45 s. The compound requirement was split into "Kotlin Multiplatform" and "Android accessibility"; the camera requirement was rated transferable citing the native camera entry; German, which nothing documents, stayed unknown. The model labelled the camera requirement "CameraX" instead of "KMP camera integration", which the learner can edit.
- **Measured with the operator's model (2026-11-27, `Qwen/Qwen3-14B-AWQ` on a local vLLM, OpenAI-compatible):** the smoke test in `llmon-api` returned schema-valid JSON. In the end-to-end flow (built server, throwaway database, same settings) reading a short CV took about 10 s and a full brief analysis about 8 s. Kotlin Multiplatform, Android accessibility and the camera requirement (labelled "CameraX") were rated direct with citations; German stayed not documented.
- **The small model mislabels requirements.** → Fixed validation rules downgrade uncited claims to unknown; every result is editable; the learner decides.
- **Shared model server load** (assma and ellma use it too). → One task at a time per app (the queue); assma's runaway guard and part timeouts apply.
- **Copied inference code drifts from assma.** → Keep file names and contents aligned and note the origin in `AGENTS.md`.
- **Personal data in prompts.** → Self-hosted by default; the privacy text names the condition for external providers; prompts and answers are never logged (assma's `ModelError` already avoids content).

## Migration Plan

- New collections only; no existing data changes.
- Deploy:
  1. add the `LLM_*` / `OLLAMA_*` lines to `.env` (re-run `npm run setup:environment`, which keeps existing secrets);
  2. run `npm run verify:infrastructure`;
  3. rebuild the stack;
  4. run `docker exec llmon-api node dist/scripts/inferenceSmoke.js`.
- Rollback: redeploy the previous images. The new collections are ignored by the old code.

## Open Questions

None. The production model is not a decision for this change: the administrator chooses it in `.env` (see D1).
