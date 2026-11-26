# Tasks

## 1. Repository scaffold

- [x] 1.1 Create the root `package.json` (workspaces and scripts as in ellma, name `llmon`), `tsconfig.json`, `tsconfig.tests.json`, prettier config, `.gitignore` (including `.env`), `.dockerignore` and `.env.example` with llmon names, ports and `VITE_PROJECT_GITHUB_URL`. Verify with `npm install --registry $NPM_REGISTRY`, which succeeds
- [x] 1.2 Create the `shared`, `server`, `web` and `admin` workspace packages with their `package.json`, `tsconfig.json` and Vite configs (dev ports 5184/5185, `strictPort`). Verify with `npm run check`, which passes on the empty packages

## 2. Shared contracts and copy

- [x] 2.1 Port `shared/src/account.ts` (roles, login, two-factor, recovery, admin contracts, `canManageAccount`) and the `LlmonApi` client over `yappio-client`. Verify that the ported shared contract tests pass with `npm test`
- [x] 2.2 Add `shared/src/locales` (en, de) with copy for landing, workspace shell, empty states, account, admin, mail and legal, taking the English text from `docs/prototype`. Add the equal-keys test and verify it passes

## 3. Server platform and accounts

- [x] 3.1 Add `server/src/index.ts` (Yappio `appId: "llmon"`, port 4200, production check for the `llmon` DB) and `platform/` (boundary, access, endpoint, errors, rateLimit, yappio). Verify that `GET /yappio/health` returns 200 on a dev instance
- [x] 3.2 Port `account/` (routes, service, repository, secrets, totp) and the `LlmonAccountSecurity` model under `/api/llmon/account`. Verify that `server/tests/account.test.ts` covers wrong-password parity, attempt limits, single-use backup codes, session invalidation on password change, and recovery expiry and its no-mail state (accounts spec)
- [x] 3.3 Add the central owned-model registry used by `deleteUser`, and own-account deletion with password confirmation. Verify with a test that fails if a `Llmon*` model is not registered and that deletion removes owned records
- [x] 3.4 Add the boundary tests. A non-admin calling the generic collection API is refused, and a foreign `ownerId` reads as not found. Verify they pass with `npm run test:database`
- [x] 3.5 Port `admin/` routes and service under `/api/llmon/admin` (overview totals, account list, role change, 2FA off, reset mail, delete). Verify with tests that non-root admins cannot manage admins and that responses contain no learning content

## 4. Web app

- [x] 4.1 Port the design kit styles, Inter font, lime mark and demo assets into `web/` (theme tokens, light/dark, lime/mint/amber roles). Verify that both themes render and that the choice persists across reload
- [x] 4.2 Build `LandingPage` (hero, three steps, demo showcase with reduced-motion stills, sign-in/register entries) to match `docs/screens`. Verify against the screens in both themes and with reduced motion turned on
- [x] 4.3 Add `ProjectGitHubLink` driven by `VITE_PROJECT_GITHUB_URL` in the landing header, landing footer and workspace footer. Verify both platform-spec scenarios (new tab with accessible name, and the "forthcoming" dialog when unset)
- [x] 4.4 Build the auth, recovery and account pages (sign-in with code step, register, forgot/reset, password change, two-factor setup with backup codes, delete account). Verify each accounts-spec scenario manually on a dev instance
- [x] 4.5 Build the workspace shell: navigation rail, mobile menu, routes for Dashboard, Skills, Education Plan and Progress with empty states, keys 1–4, the `?` shortcuts dialog, Esc, the language switch, and redirect-after-sign-in. Verify the workspace-spec scenarios
- [x] 4.6 Add the legal pages and footer (privacy, terms, cookie settings, imprint from `VITE_LEGAL_*`). Verify that the imprint shows the "details missing" state when unset

## 5. Admin site

- [x] 5.1 Port the `admin/` SPA (login, overview, accounts) with llmon copy and branding. Verify that a user-role account is refused and that the initial admin can manage a learner (administration spec)

## 6. Hosting and documentation

- [x] 6.1 Add `docker/` (compose with `llmon-web`, `llmon-admin` and `llmon-api` on `dev-proxy`, Dockerfiles, nginx configs, `traefik.yml`, `setup-environment.mjs`, `verify.ts`, `with-test-database.mjs`) and `yappai.host.yaml`. Verify that `npm run verify:infrastructure` passes
- [x] 6.2 Replace `README.md` with the product summary, a link to `docs/`, stack, Yappio package access through the registry, configuration, the develop/verify/host steps, and notes. Add `AGENTS.md` with the structure and the security rules. Verify by following the README from a clean clone up to `npm run dev`

## 7. Integration check

- [x] 7.1 Run `npm run check && npm test && npm run build && npm run test:database`, then start the compose stack. Verify that all three health checks are green, and that a new learner can register, see the empty Dashboard, switch views, theme and language, and delete the account

## Workflow follow-up

- Select the licence and add `LICENSE` before the repository is published (design.md, Open Questions).
- Set `VITE_PROJECT_GITHUB_URL` once the public repository exists.
- Archive the change after review.
