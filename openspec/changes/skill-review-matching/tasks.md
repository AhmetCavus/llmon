# Tasks

## 1. Model foundation (ported from assma)

- [ ] 1.1 Port `platform/inference/` (provider, config, ollama, local, openaiChat, claude, schema), `platform/modelJobs.ts`, `structuredAnswer`/`closeJson` and `fenced` from assma, with only renames (`LlmonError`, imports). Port assma's unit tests for config parsing, the runaway guard, `closeJson`, `fenced` and the job queue (queueing, replace by kind, cancel, owner isolation, abandonment) and verify they pass with `npm test`
- [ ] 1.2 Wire the provider at startup in `server/src/index.ts`, add `GET /api/llmon/model/status` and `scripts/inferenceSmoke.ts`. Verify that the status endpoint reports `available: true` with the shared Ollama on a dev instance, and `false` with an unreachable `OLLAMA_URL`
- [ ] 1.3 Add `LLM_*` / `OLLAMA_*` to `.env.example`, `docker-compose.yml` (api service, as in assma), `setup-environment.mjs` (Ollama defaults) and `yappai.host.yaml` (Ollama health check). Replace the "no Ollama" assertion in `docker/verify.ts` with checks for these settings. Verify that `npm run verify:infrastructure` passes

## 2. Shared contracts and rules

- [ ] 2.1 Add `shared/src/experience.ts`, `skills.ts` and `briefs.ts` (zod contracts, levels, statuses, categories, limits, `skillKey` normalisation, requirement ids, brief fingerprint). Verify with tests for key normalisation (case, accents, spacing), id stability and fingerprint changes
- [ ] 2.2 Add `shared/src/matching.ts` (validation rules D4, `reviewState`, `skillStatusCounts`). Verify with tests: unknown labels dropped, an uncited direct becomes unknown, an uncited gap becomes unknown, a missing requirement number stays unknown, exact matches win, decided requirements and outdated detection
- [ ] 2.3 Add `shared/src/cvImport.ts` (assma's limits, `splitCvText` with overlap, suggestion normalisation and merge, "already present" marking). Verify with tests for part boundaries, overlap de-duplication and alias matching
- [ ] 2.4 Add EN/DE copy for model status, import, Skills page, brief review, Dashboard cards and errors, and the `LlmonApi` client methods (D7). Verify that the equal-keys locale test passes

## 3. Experience and skills (server)

- [ ] 3.1 Add the `LlmonExperience` and `LlmonSkill` models (unique `(ownerId, key)`) and register both in `OWNED_COLLECTIONS`. Add experience and skill routes, services and repositories using `ownedRecord`, including alias-aware duplicate refusal and removal of deleted experience from skill evidence. Verify with `npm run test:database` tests for CRUD, duplicate refusal, foreign ids (404), evidence cleanup and account deletion leaving no records
- [ ] 3.2 Add the CV import job (`experience/cvImport.prompt.ts`, reader, service: start, poll, cancel, apply) with the 20-per-hour limit. Apply saves only the selection: new skills as Needs review/Unassessed with source `cv`, existing skills gain evidence. Verify with database tests using a stub provider (no real model) for apply, de-duplication, limits and another account's job id

## 4. Briefs and matching (server)

- [ ] 4.1 Add the `LlmonBrief` model (registered in `OWNED_COLLECTIONS`) with routes for CRUD, requirement edits and decisions (D5 write-through to skills). Verify with database tests: confirm makes the skill Established, learn makes it Learning with target and outcome, skip defers an existing Needs review skill, and decisions survive requirement edits
- [ ] 4.2 Add the extraction and judgement prompts (fenced data, schemas as in D3) and the analyse job: fingerprint cache, exact matches before the model, judging only undecided requirements, validation through `shared/matching.ts`, and the 30-per-hour limit. Verify with stub-provider tests: a cached extraction is not called again, a prompt-injection brief gets the normal rules, an unreadable answer fails the job without saving, and invented citations become unknown
- [ ] 4.3 Run the smoke test and one real brief analysis against the shared Ollama `qwen3.5:4b` with the docs scenario (KMP camera brief vs. a profile with native Android camera work). Verify that the requirements are split and the camera requirement cites the experience entry. Record the timings in the change's notes in `design.md` Risks

## 5. Web

- [ ] 5.1 Copy `docs/prototype/education.css` unchanged to `web/src/styles/kit-education.css` and import it. Build the Skills page (filters, register table, review line, add/edit dialog with levels and status, delete). Verify the skill-profile scenarios in the browser against `docs/screens/skills-*.png` in both themes and on a phone
- [ ] 5.2 Add `lib/cvText.ts` (pdfjs-dist legacy build with a same-origin worker, mammoth), `useModelJob` and the Import skills dialog (paste or file, model status, progress with part and queue position, cancel, review with selection and "already present", save). Verify with a text PDF, a .docx and a scanned PDF (the "no text" message), and that closing the review saves nothing
- [ ] 5.3 Add the "Add project brief" dialog (Dashboard and Skills) and the brief review page `/skills/briefs/:id`: requirements editor, states with cited evidence side by side, decision forms, outdated line with reassess, and model-unavailable manual mode. Verify the skill-review scenarios in the browser, including the docs scenario "A skill is missing from the CV"
- [ ] 5.4 Replace the Dashboard empty state with the "Skills to review" card, the briefs list with review progress and "Add project brief", following `docs/screens/dashboard-*.png`. Verify the Dashboard summary scenario and that a new learner still sees the empty state

## 6. Operations and documentation

- [ ] 6.1 Show the model id and reachability in the admin overview (`system`). Verify with the admin database test and in the admin site
- [ ] 6.2 Update the privacy and terms texts (EN/DE) for model processing and the new stored data. Update `README.md` (features, model settings, smoke test) and `AGENTS.md` (inference layer origin, validation rules, owned collections). Verify that the locale test passes and the README commands run as written

## 7. Integration check

- [ ] 7.1 Run `npm run check && npm test && npm run build && npm run test:database && npm run verify:infrastructure`, rebuild the llmon stack with the Ollama settings and run the smoke test in `llmon-api`. Verify end to end on the stack that a learner can import a CV, add the KMP brief, review it, set a learning goal and see it under Learning on the Skills page and on the Dashboard

## Workflow follow-up

- Decide which model llmon uses in production (shared Ollama or assma's GPU server) and set `LLM_*` in `.env`.
- Archive the change after review.
