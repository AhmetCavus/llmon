# Proposal

## Why

The Dashboard and Skills views are empty states. llmon cannot yet do the first step of its product loop (`docs/llmon-Concept.md`, First version): compare a project's requirements with the learner's experience and let the learner confirm what they know, choose what to learn, or skip a suggestion. Every later capability (education plan, progress, handoffs) needs the skills this step produces.

Keyword matching cannot do the job ("native camera work" vs. "KMP camera integration"), and a model on its own is not reproducible or trustworthy. assma solved the same problem with a hybrid approach: a self-hosted model interprets text in a few schema-constrained calls, code validates every answer and decides the visible outcome, and the person has the last word. llmon adopts that LLM approach.

## What Changes

- **Model foundation (ported from assma):**
  - one inference provider layer chosen by `LLM_*` settings: local Ollama by default, OpenAI-compatible servers such as vLLM, or OpenAI and Claude;
  - schema-constrained JSON answers with a runaway guard;
  - an in-memory queue that runs one model task at a time, with progress, cancel and polling;
  - an availability check and a smoke-test script.
- **Profile import:**
  - The learner pastes CV text or picks a PDF or Word file. The file is turned into text in the browser and never uploaded.
  - The model reads the text in parts and suggests experience entries and skills.
  - The learner chooses what to keep. Nothing is saved without that review.
  - Manual entry of experience and skills is always available.
- **Project briefs:** the learner adds a brief (title, optional link kept as a reference, description) from the Dashboard or Skills page.
- **Requirement extraction (model call 1):** the brief is split into individually reviewable requirements (skill, mandatory or optional, category). The result is cached by a fingerprint of the brief. The learner can edit, add or remove requirements.
- **Matching (model call 2 plus code):**
  - Each requirement is judged against the learner's experience entries and skills as direct, transferable, partial, gap or unknown, citing the supporting entries.
  - Code applies fixed rules:
    - an exact or alias match to a confirmed skill is direct without the model;
    - a supporting state without a valid citation becomes unknown;
    - a gap without cited related experience becomes unknown, because missing documentation is not missing experience.
- **Skill review:**
  - The requirement and the cited profile evidence are shown side by side.
  - The learner confirms prior experience (level and evidence), chooses a learning goal (target level and outcome), or skips.
  - Decisions are keyed by stable requirement ids and survive reassessment.
- **Skills page (design kit):**
  - The skill profile table has filters: All, Learning, Needs review, Established, Deferred.
  - Skills can be added, edited and removed.
  - A "needs your review" line leads to the next open suggestion.
  - Each skill shows its source (brief requirement, CV or manual).
- **Dashboard:** "Add project brief", a "Skills to review" card and the learner's briefs replace the empty state once data exists. Session parts stay for the education-plan change.
- **Operations:**
  - the admin overview shows the configured model and whether it is reachable;
  - the privacy and terms texts describe the model processing;
  - Compose, setup and infrastructure verification gain the `LLM_*` and Ollama settings.

Out of scope: importing from assma and exporting to ellma (the handoffs change), education plans and sessions, the "Ask llmon" assistant, and fetching project pages from a link.

## Capabilities

### New Capabilities

- `model-assistance`: how llmon runs language-model tasks for a learner. This covers queued background work with progress and cancel, availability shown honestly, text treated as data, every answer validated before use, and the learner deciding what is kept.
- `profile-import`: bringing the learner's experience into llmon from pasted text, PDF or Word, reviewed before saving, plus manual experience entries.
- `skill-profile`: the learner's skills with current and target level, status (Learning, Established, Needs review, Deferred), outcome, evidence and source, as shown on the Skills page.

### Modified Capabilities

- `skill-review`: the existing "Skill review" requirement stays as written. Requirements for project briefs, requirement extraction, hybrid matching with fixed validation rules, and decisions that survive reassessment are added.

## Impact

- **Server:**
  - `platform/inference/` and `platform/modelJobs.ts` ported from assma;
  - new feature folders `experience/`, `skills/` and `briefs/` (router, service, repository, prompts);
  - new owned collections `LlmonExperience`, `LlmonSkill` and `LlmonBrief`, registered for account deletion;
  - `scripts/inferenceSmoke.ts`.
- **Shared:** contracts and deterministic rules (`matching.ts`, `skills.ts`, `briefs.ts`, `experience.ts`, CV text splitting), EN/DE copy, API client methods.
- **Web:**
  - Skills page and dialogs, brief review page, Dashboard cards, CV import dialog;
  - `pdfjs-dist` and `mammoth` for reading files in the browser;
  - the pdf.js worker is served from the same origin, which the existing CSP (`default-src 'self'`) already allows.
- **Admin:** a model status row in the overview.
- **Configuration and hosting:**
  - `LLM_PROVIDER`, `LLM_MODEL`, `LLM_LOCAL_PROTOCOL`, `LLM_BASE_URL(_DOCKER)`, `LLM_API_KEY`, `LLM_MAX_OUTPUT_TOKENS` and `OLLAMA_*`, so the administrator can configure any provider and model in `.env`;
  - left unset, the API container uses the shared `ollama` container on `dev-proxy`;
  - `verify.ts` now expects these settings instead of rejecting Ollama.
- **Legal texts:** the privacy notice gains a model-processing section, and the terms say that suggestions can be wrong.
