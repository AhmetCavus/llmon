# llmon — personal learning planner

## Sources of truth

- **Product**: `docs/` (concept, spec, prototype, screens). It is not edited as part of implementation work and is excluded from formatting.
- **Implementation plan**: OpenSpec changes in `openspec/changes/`. Durable requirements live in `openspec/specs/`.
- **Platform pattern**: ellma (`../elma`) and assma (`../assma`). llmon's platform code was ported from ellma; keep file names and structure aligned, so differences stay easy to compare.

## Structure

- `shared/`: canonical contracts (zod), EN/DE copy (`locales/`), the project link helper and the `LlmonApi` client over `yappio-client`.
- `server/`: Yappio bootstrap (`index.ts`), private models in `models/`, feature folders (`account/`, `admin/`, `experience/`, `skills/`, `briefs/`, `model/`, `profile/`, `plans/`, `sessions/`, `resources/`, `assistant/`, `progress/`, `roles/`) with prompts in `*.prompt.ts`. Every feature is layered as router → controller → service → repository:
  - `*.routes.ts` only maps paths to controller functions (`router.get("/", controller.info)`).
  - `*.controller.ts` reads the request (session account via `accountOf`, params, body, client address), calls a service and sends the result with `reply()`; no rules, no data access. Express 5 forwards a rejected controller to `apiErrors`, the one place that turns errors into llmon's JSON answers.
  - `*.service.ts` holds the rules and orchestration; it calls repositories (its own or another feature's), never a model.
  - `*.repository.ts` is the only place that touches `models/` or Yappio's collections.
    Never let a router or controller call a repository or model directly. `platform/` holds the CORS and API boundary, account access, `endpoint.ts` (`reply` and the `apiErrors` handler), errors, attempt limits, `owned.ts` (account-scoped lookups), `inference/` and `modelJobs.ts`.
- `web/`: React SPA. `pages/LandingPage`, auth, account, legal pages and the four views (`DashboardPage`, `SkillsPage`, `EducationPage`, `ProgressPage`). `components/Shell` is the signed-in workspace (rail, drawer, keys). Styles: `styles/kit-*.css` are copied unchanged from `docs/prototype`; app additions go in `styles/app.css` and use only the kit's tokens.
- `admin/`: separate React SPA for administrators on its own host.
- `docker/`: three services (`llmon-web`, `llmon-admin`, `llmon-api`) on `dev-proxy`, reusing `shared-mongo`.

## Guidelines

Use strict TypeScript, descriptive names and small feature components. Keep contracts, rules and all UI copy in `shared`, and keep `en` and `de` in sync (a test enforces equal keys). Follow the design kit for layout and typography. Colours go through the roles defined at the top of `styles/app.css`, each with `-soft`, `-edge` and `-ink` variants:

- `--primary` (the kit's lime): main actions and "today" only;
- `--secondary` (sea blue): navigation, selection, chips, information, progress and links;
- `--tertiary` (violet): the assistant and strategic goals;
- `--positive` (mint green): completed learning;
- `--negative` (red): errors and destructive actions;
- amber (`--amber`) stays for suggestions that need review.

Each learning goal has one of ten colours (`SKILL_COLORS`, chosen in the skill dialog, the least-used one by default); show it with `GoalMark` (the lime mark tinted, in the rail), `GoalDot` or `GoalTag` (`components/learn/GoalTag.tsx`) and the `--goal-*` tokens, never as a role colour. Do not use lime for anything else; the kit's lime states are re-pointed to these roles in `app.css`. The landing page and the admin app (`admin/src/styles.css`) use the same roles. The landing tour (`web/public/tour`) is recorded in llmon itself with a sample profile and a stub model; re-record it when the screens it shows change. Never commit `.env`, credentials or user data.

## Accounts and data

- Every record carries `ownerId`; every query and write filters by it. Build single-record lookups with `ownedRecord` (`platform/owned.ts`) so another account's record reads as not found.
- Every new `Llmon*` model must be added to `OWNED_COLLECTIONS` in `server/src/models/owned.ts` (today `LlmonExperience`, `LlmonSkill`, `LlmonBrief`, `LlmonProfileState`, `LlmonSession`, `LlmonResource`, `LlmonRole`). When someone deletes their yappai account or leaves llmon, yappio-auth sends a deletion event and `deleteOwnedRecords` removes the records of every listed collection, and `server/tests/owned.test.ts` fails for a missing model.
- People sign in on yappio-auth (`https://auth.yappai.de`), following yappio's guide "Moving an app to yappio-auth". The API takes only its access tokens for its own resource (`oauth` in `server/src/index.ts`, `AUTH_ISSUER` and `LLMON_API_URL`). `requireAccount` (`platform/access.ts`, over Yappio's `requireAccessToken()`) is the single gate. Do not add a route that authenticates another way.
- `ownerId` is the person's `sub` in yappio-auth, an opaque string (an imported 24-character id or a UUID); never validate it as a MongoDB id. With `oauth`, Yappio closes its own login routes and admits only admin and root tokens to its generic collection API.
- The sites use `createAuth()` from `yappio-client` (`llmon-web`, `llmon-admin`); tokens stay in memory. Restore a session only on workspace pages, and send `/login` and `/signup` straight to yappio-auth; the sign-in page shows itself only after an unsuccessful sign-in, so it cannot loop. Password, second factor, leaving llmon and deleting the account are on yappio-auth (`session.accountUrl`).
- The admin API returns totals, never learning content. People, roles and second factors are administered by root on yappio-auth.

## Language model

- `platform/inference/` (provider interface, Ollama, OpenAI-compatible, OpenAI and Claude adapters, settings, strict schemas, `answer.ts`, `fence.ts`) and `platform/modelJobs.ts` are ported from assma. Keep file names and contents aligned with `../assma/server/src/platform/` so fixes can move between the apps; llmon's only intended difference is that it has no default model.
- The model is the operator's choice in `.env` (`LLM_*`, `OLLAMA_*`). Code, prompts and tests must not assume a particular model. Without a model the API starts and reports it unavailable; every feature except automatic reading keeps working.
- The model only interprets text. Every model task runs on the `modelJobs` queue, uses a schema-constrained call through `structuredAnswer` (or a streamed reader), and puts third-party text inside `fenced()` tags. Never log prompts or answers.
- Code decides what the learner sees: CV suggestions are normalised against the CV text (`shared/src/cvImport.ts`), and brief matching follows the rules in `shared/src/matching.ts` (unknown labels dropped, no supporting state without a citation, no gap without cited related experience, unanswered requirements stay unknown, exact matches with Established skills win), and plans follow `shared/src/plans.ts` (session count and durations from the budget, priority from mandatory requirements, placement 09:00–21:00 on a 30-minute grid without overlaps, the model only words sessions and suggests https resources, template fallback; each planned session has 3–5 steps whose minutes `fitSteps` makes add up, a deliverable and a done-when check; `checkPlanSession` flags vague titles, outcomes over 25 words and missing steps or deliverables, and `generatePlan` in `server/src/plans/plan.generate.ts` asks for at most one revision, then each slot keeps its first passing version or the template). `generatePlan` touches no repository: the plans service passes the learner's context (related experience, review verdicts, Established skills, completed sessions of the goal), the goal's strategic goal (`skill.strategy`, paced with `weeksLeft`) and the builder answers, which are never stored. Every plan states a week goal (`pickWeekGoal`: the learner's aim, else the model's, else the template's); a certification is suggested only for an unnamed certification goal (`pickCertification`) and stored only when the learner adopts it. A preview can be revised from feedback (`revision` on the preview input: the wording on screen plus up to 500 characters); the feedback is never stored, durations stay, a failing slot keeps the wording on screen, an unusable revision fails instead of becoming a template, and without a model it answers `model_unavailable`. Measure prompt or model changes with `server/src/scripts/planEval.ts`. Change those rules only with their tests. The assistant (`server/src/assistant/`, ported from assma's with the same request parameters and limits) only proposes: `normaliseAnswer` keeps an action only when the open page offers that service, matches skills by name against the learner's own, opens a plan only for a learning goal, completes only an open session of this week and revises a plan only with non-empty feedback while the plan builder offers `revise_plan`.
- Sessions store the learner's local date and time (`YYYY-MM-DD`, `HH:MM`), never a time zone; the browser sends its `today`, accepted within one day of the server's date. Suggested resource links are never fetched.
- Nothing a model suggests is saved before the learner accepts it. Decisions are keyed by stable requirement ids (`shared/src/briefs.ts`) and must survive re-extraction and reassessment.
- Roles (`server/src/roles/`, rules in `shared/src/roles.ts`) group skill requirements. A role is one the learner holds (`current`, the default) or aims for (`target`); `ROLE_RELATIONS` may grow. Coverage (`roleCoverage`) is computed, never stored: a requirement is met when its linked skill is not Deferred and its target reaches the requirement's; "Ready" only for a target role with all must-haves met. A role draft (`POST /roles/drafts`, job kind `role`) comes from the model's own knowledge when no source is given, else from up to 5 pasted texts and analysed briefs read with the brief extraction prompt; `mergeRoleSources` decides must-have (mandatory in at least half the sources), order, the cap of 15 and default targets. Links are exact names or aliases first (`linkRequirements`); the model may only propose a link to one of the learner's own skills by its label, shown as a suggestion. Drafts and pasted texts are never stored and there is no web search or link fetching. Saving (`roleSaveSchema`) applies each row's choice (link, new learning goal, unlinked, skip), raises a target only upwards and only when asked, and keeps a requirement's id on edit through `replaces`; deleting a skill unlinks it from roles, deleting a role keeps the skills.
- Skill details (`POST /skills/details`, job kind `skill-details`) suggest an outcome, aliases, up to 8 milestones and a certification; the dialog applies only the parts the learner accepts. Milestones (`{id, text, done, doneAt}`, `nextMilestones`) belong to the skill; plans get the open ones in order, and the plan prompt carries the milestone rule and `<open_milestones>` only when there are any, so other plans keep their measured prompt.

## Workspace

- The four views and their order live in `WORKSPACE_VIEWS` (`web/src/lib/router.ts`); keys `1`–`4` follow it. Signed-out visits to a view go to `/login?next=<view>` and return there after sign-in. A brief's review lives at `/skills/briefs/<id>` (`BRIEF_PATH`).
- Workspace data (experience, skills, briefs, model status, this week's sessions, kept resources and the learner's local `today`) comes from `LearningProvider` (`web/src/lib/learning.tsx`); refresh it after every change. Background tasks are followed with `useModelJob`.
- The GitHub link is `ProjectGitHubLink`, driven only by `VITE_PROJECT_GITHUB_URL` (https). It must stay in the landing header, landing footer and workspace footer.
- The assistant ("Ask llmon") lives in `web/src/lib/assistant.tsx` and `components/LlmonDock.tsx` on every signed-in page. Pages offer services with `useAssistantPage`; registrations form a stack, so a dialog's services (the plan builder's `revise_plan` and its preview as `plan` context) win while it is open and the page's return when it closes. The action runs through the page's normal API calls. A `Dialog` with `assistant` hosts the dock (a portal into the modal, which would otherwise make it inert); `ask(question)` opens the dock with llmon's own question, without a model call.
- Progress (`ProgressPage`) reads a past or current week or month through `GET /progress` (read-only; changing a session stays with the current-week rule of `sessions/`). Its figures (learning time, sessions completed, skills practised, chart buckets, time by skill, history order) come only from `shared/src/progress.ts`. Evidence is a note (≤ 1,000 characters) and an https link on a completed session, saved through `PUT /sessions/:id/evidence` in any week and kept when the session is reopened; the link is shown and opened, never fetched, and never sent to a model. On Progress the assistant gets the shown period's figures, read by the server.
- Dialogs close only on Esc, their close button or their own actions, never on a click beside them. The conversation stays in the tab's session storage, never on the server. It owns `/`, Space (talk), `V` and Ctrl/⌘ J.
- Single-key shortcuts must use `isPlainShortcut`. Update the shortcut copy in both locales when adding one.

## Legal pages

`/privacy`, `/terms` and `/imprint` are open signed in or out. Texts are in `copy.legal` and must stay true to what the code does: update them when llmon starts storing something new, adds a third-party service or shows administrators more. Operator details come only from `VITE_LEGAL_*`.

## Verification

Build shared first. Run `npm run check`, `npm test`, `npm run build`. `npm run test:database` boots the built server against a throwaway `llmon_test_*` database on shared-mongo and drops it afterwards. `npm run verify:infrastructure` validates Compose, routing and the manifest with Yoster's discovery code. Never run tests against the production database.
