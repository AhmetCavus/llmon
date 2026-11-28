# llmon

> **Status: Early test.** Accounts, the workspace, the admin site, hosting, skill review (CV import, project briefs, hybrid matching) and the education plan are in place. Progress and the assma/ellma handoffs arrive in their own changes. Expect breaking changes and data model changes without migration.

**llmon** is an open-source personal learning planner. It turns the skills in a project brief into a learning plan that fits your week: compare a project's requirements with your experience, choose what to learn, schedule practice and keep the evidence. It belongs to the yappai app family with [ellma](https://ellma.yappai.de) (personal goals) and [assma](https://assma.yappai.de) (project acquisition), and is built on the same Yappio foundation.

## Product documents

The product's source of truth is [`docs/`](docs/README.md):

- [`docs/llmon-Concept.md`](docs/llmon-Concept.md): product and platform direction.
- [`docs/llmon-Spec.md`](docs/llmon-Spec.md): the draft specification.
- [`docs/prototype/`](docs/prototype/index.html) and [`docs/llmon-prototype.html`](docs/llmon-prototype.html): the interactive design kit the app's look follows.
- [`docs/screens/`](docs/screens) and `docs/llmon-UX-designs.pdf`: the screen designs.

Implementation work is planned as OpenSpec changes under [`openspec/`](openspec).

## What it does today

| Area               | Features                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Landing**        | Introduction, the three steps of a plan, the animated product demos (stills with reduced motion), GitHub link, light/dark.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Workspace**      | Dashboard, Skills, Education Plan and Progress in a navigation rail (a menu on phones), keys `1`–`4`, `D` for the theme, `?` for shortcuts, English and German. The rail lists your skill goals. Progress shows its empty state for now.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Skills**         | The skill profile from the design kit: levels, targets, statuses (Learning, Needs review, Established, Deferred), filters, sources and evidence. Experience entries by hand or from a CV (paste, PDF or Word, read in the browser), always reviewed before saving.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Skill review**   | Add a project brief; a language model splits it into requirements and compares each with your experience. Fixed rules check every answer (no evidence, no claim; nothing documented means "unknown", not a gap). You confirm, learn or skip each requirement; decisions survive reassessment. The Dashboard shows skills to review and each brief's progress.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Education Plan** | Build a plan for a learning goal: choose the minutes it gets this week, and llmon splits them into sessions and places them in free time (09:00–21:00, no overlaps, spread across days). The model words each session with 3–5 steps, a result and a done-when check, using your related experience, review results, completed sessions and your answers (week aim, learning style, setup); llmon checks every session and asks once for a revision when one is vague. It also suggests resources and certificates, marked unverified and linked to the sessions that use them; without a model a template plan is offered. Each learning goal has a colour (ten to choose from, changeable later) shown in the rail, the week and on its tags. Each skill can have a strategic goal (a certification, a project, a requirement or a level, with an optional target date); plans work toward it, state the week's goal and, for a certification without a name, suggest one you can adopt. Revise a preview by saying what does not fit, in the builder or to the assistant, which opens inside the builder and asks. Dialogs only close on Esc or their buttons. Nothing is saved before "Add to week". Week, Priorities and Resources views, a session dialog to move, resize, complete or delete sessions, and "Up next" on the Dashboard. |
| **Ask llmon**      | An assistant on every signed-in page, ported from assma: write (`/`) or talk (Space, browser speech recognition), replies stream in and can be read aloud (`V`). It knows the open page and can open pages, add skills or set their learning status (Skills), open the plan builder for a goal or mark a session complete (Education Plan), revise a plan preview from your feedback (plan builder); each action goes through the normal checks. Works with whichever model the operator configures.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **Accounts**       | Registration, sign-in through llmon's own endpoint with attempt limits, password change (signs other devices out), two-factor sign-in with backup codes, password reset by email, and deleting your own account with all data.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Admin site**     | A separate site for admins and root: totals, accounts and the language model's reachability, never learning content. Grant or remove admin rights, switch off two-factor sign-in, send a reset email, delete an account.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Legal**          | Data privacy, terms, cookie settings and imprint on every page; operator details come from configuration.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## Built on Yappio

**Yappio** is yappai's backend framework for Node.js: accounts with hashed passwords and JWT sessions, collections on MongoDB, platform metadata, health and admin access. llmon adds its own routes under `/api/llmon` and closes Yappio's generic API to everyone but administrators, so learners only ever reach their own records. Every llmon record carries the `ownerId` of its account.

### Package access

Yappio (`yappio@2.0.0`, `yappio-client@1.0.3`) is **not on the public npm registry**. It is distributed through yappai's private Verdaccio registry. To install llmon you need access to that registry (set `NPM_REGISTRY` in `.env`, see `.env.example`). Without it, `npm install` cannot resolve the two Yappio packages. Everything else comes from the public npm registry.

## Stack

- **Server** (`server/`): Express via Yappio, Mongoose collections on `shared-mongo` / database `llmon` (`LlmonAccountSecurity`, `LlmonExperience`, `LlmonSkill`, `LlmonBrief`, `LlmonProfileState`). Model access goes through `server/src/platform/inference/` (ported from assma) and one in-memory task queue.
- **Web** (`web/`): React 18 + Vite, no router or UI framework. The styles are the design kit's (`web/src/styles/kit-*.css`) plus `app.css`.
- **Admin** (`admin/`): a second small React + Vite app on its own host.
- **Shared** (`shared/`): zod contracts, English and German copy, and the typed `LlmonApi` client.

## Develop

Requirements: Node.js 22 or newer, access to the Yappio registry, and a MongoDB (the yappai host uses `shared-mongo`).

```bash
npm install --registry <your Yappio registry>   # e.g. the NPM_REGISTRY value in .env.example
cp .env.example .env                             # or: npm run setup:environment (yappai host)
npm run dev                                      # API :4200 + web :5184 + admin :5185
```

Set at least `DB_URI`, `JWT_SECRET` (32+ characters), `INITIAL_ADMIN_USER` and `INITIAL_ADMIN_PASS` in `.env`. `ALLOWED_ORIGINS` must include the web and admin dev origins. Optional settings:

| Setting                   | Effect                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `VITE_PROJECT_GITHUB_URL` | The repository behind the GitHub link (https), by default https://github.com/AhmetCavus/llmon. Empty: the link says it is coming.     |
| `MAIL_*`                  | SMTP over TLS for password-reset emails. While empty, the recovery page says reset is off.                                            |
| `VITE_LEGAL_*`            | Operator details for the imprint. While empty, the imprint says they are missing.                                                     |
| `LLM_*`, `OLLAMA_*`       | The language model that reads CVs and briefs, see below. While no model is named, automatic reading is off and everything else works. |

### Language model

llmon works with any model the operator configures in `.env`; it has no default model. Every setting is explained in `.env.example`:

- **Ollama** (`LLM_PROVIDER` empty): `OLLAMA_URL` (`OLLAMA_URL_DOCKER` inside the container) and `OLLAMA_MODEL`, for example a model from the shared `ollama` container on the yappai host.
- **Another self-hosted server**: `LLM_PROVIDER=local`, `LLM_LOCAL_PROTOCOL=ollama` or `openai-compatible` (vLLM, llama.cpp), `LLM_BASE_URL` (`LLM_BASE_URL_DOCKER`), `LLM_MODEL` and optionally `LLM_API_KEY`.
- **Hosted**: `LLM_PROVIDER=openai` or `claude` with `LLM_MODEL` and `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`. Hosted providers receive the learner's CV and brief text; name the provider in the privacy text before switching.

Check the configured model end to end with the same code path as the API:

```bash
npm run build -w shared && npm run build -w server
node server/dist/scripts/inferenceSmoke.js       # with the settings from your shell / .env
docker exec llmon-api node dist/scripts/inferenceSmoke.js   # in the running container
node server/dist/scripts/planEval.js             # scores plans for 12 sample goals (add --verbose)
docker exec llmon-api node dist/scripts/planEval.js
```

`planEval` runs fixed sample goals (no personal data) through the same plan code as the API and prints, per goal, whether the model's sessions passed llmon's quality checks, whether a revision was needed, the week goal, a suggested certification and how long it took, then a summary. Some goals have a strategic goal and one is revised from feedback. Run it once per model setting to compare.

The first administrator is created by Yappio at first start. Sign in to the admin site with the name `admin` and `INITIAL_ADMIN_PASS`.

## Verify

```bash
npm run check && npm test && npm run build
npm run test:database          # isolated llmon_test_* database on shared-mongo, dropped afterwards
npm run verify:infrastructure  # compose, routes, Yoster manifest discovery
```

## Host with Yoster

llmon runs like ellma and assma: three containers (`llmon-web`, `llmon-admin`, `llmon-api`) on the external `dev-proxy` network, the shared `shared-mongo`, and Traefik routes from `infra/traefik/dynamic/`. Yoster discovers the app through `yappai.host.yaml`.

1. `npm run setup:environment`: creates the `llmon` DB user on shared-mongo, writes `.env` (mode 0600) with generated secrets and the shared Ollama address, and installs `infra/traefik/dynamic/llmon.yml`. It chooses no model and keeps one you set: add `OLLAMA_MODEL` (or the `LLM_*` settings) to `.env`.
2. Point DNS / the Cloudflare tunnel at `llmon.yappai.de`, `llmon-admin.yappai.de` and `llmon-api.yappai.de`.
3. Optionally set `MAIL_*` and `VITE_LEGAL_*` in `.env`.
4. `npm run verify:infrastructure`, then start **llmon** from Yoster (or `docker compose --env-file .env -f docker/docker-compose.yml up -d --build`).

## Notes

- Open registration is enabled. Sign-in, code and reset attempts are limited in the API (in memory); registration is not, so add rate limiting at Traefik before going public.
- Model tasks run one at a time across the installation; each account may start 20 CV imports and 30 brief analyses per hour.
- The legal texts describe what llmon does today. Have them reviewed before opening llmon to the public, and update them when a feature stores something new.

## Licence

llmon is free software under the [GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`), the same licence as assma. You may use, study, change and share it. If you change llmon and let others use it over a network, you must offer them the source code of your changed version under the same licence.

Bundled third-party parts keep their own licences, among them the Inter font (SIL Open Font License, `web/public/licenses/Inter.txt`). Yappio is not part of this repository and is not covered by this licence; [NOTICE](NOTICE) grants the additional permission to combine llmon with it.
