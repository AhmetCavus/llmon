# llmon — personal learning planner

## Sources of truth

- **Product**: `docs/` (concept, spec, prototype, screens). It is not edited as part of implementation work and is excluded from formatting.
- **Implementation plan**: OpenSpec changes in `openspec/changes/`. Durable requirements live in `openspec/specs/`.
- **Platform pattern**: ellma (`../elma`) and assma (`../assma`). llmon's platform code was ported from ellma; keep file names and structure aligned, so differences stay easy to compare.

## Structure

- `shared/`: canonical contracts (zod), EN/DE copy (`locales/`), the project link helper and the `LlmonApi` client over `yappio-client`.
- `server/`: Yappio bootstrap (`index.ts`), private models in `models/`, feature folders (`account/`, `admin/`; later `skills/`, `plans/`, …) as router → service → repository. `platform/` holds the CORS and API boundary, account access, the endpoint wrapper, errors, attempt limits, `owned.ts` (account-scoped lookups) and `yappio.ts`, the only file that reaches into Yappio's unexported services.
- `web/`: React SPA. `pages/LandingPage`, auth, recovery, account, legal pages and `WorkspacePage` (the four views). `components/Shell` is the signed-in workspace (rail, drawer, keys). Styles: `styles/kit-*.css` are copied unchanged from `docs/prototype`; app additions go in `styles/app.css` and use only the kit's tokens.
- `admin/`: separate React SPA for administrators on its own host.
- `docker/`: three services (`llmon-web`, `llmon-admin`, `llmon-api`) on `dev-proxy`, reusing `shared-mongo`.

## Guidelines

Use strict TypeScript, descriptive names and small feature components. Keep contracts, rules and all UI copy in `shared`, and keep `en` and `de` in sync (a test enforces equal keys). Follow the design kit for layout, typography and colour roles: lime for primary actions, mint for completed learning, amber for suggestions that need review. Never commit `.env`, credentials or user data.

## Accounts and data

- Every record carries `ownerId`; every query and write filters by it. Build single-record lookups with `ownedRecord` (`platform/owned.ts`) so another account's record reads as not found.
- Every new `Llmon*` model must be added to `OWNED_COLLECTIONS` in `server/src/models/owned.ts`. Account deletion (own or by an admin) removes the records of every listed collection, and `server/tests/owned.test.ts` fails for a missing model.
- Browsers sign in through `POST /api/llmon/account/login`, never through Yappio's `/authenticate`. `requireAccount` (`platform/access.ts`) is the single gate. Do not add a route that authenticates another way.
- The boundary closes Yappio's `/password`, `/otp`, `/totp`, `/email` and `/authenticate/totp` routes and the `LlmonAccountSecurity` collection, and limits the generic collection API to admins. Do not reopen them.
- Store no readable secret: seal what must be read back, fingerprint what is only compared (`account/secrets.ts`). Answers must not reveal whether an address has an account. Guessable inputs go through a `RateLimiter`.
- The admin API returns account data and totals, never learning content. `canManageAccount` in `shared` decides who may change whom.

## Workspace

- The four views and their order live in `WORKSPACE_VIEWS` (`web/src/lib/router.ts`); keys `1`–`4` follow it. Signed-out visits to a view go to `/login?next=<view>` and return there after sign-in.
- The GitHub link is `ProjectGitHubLink`, driven only by `VITE_PROJECT_GITHUB_URL` (https). It must stay in the landing header, landing footer and workspace footer.
- Single-key shortcuts must use `isPlainShortcut`. Update the shortcut copy in both locales when adding one.

## Legal pages

`/privacy`, `/terms` and `/imprint` are open signed in or out. Texts are in `copy.legal` and must stay true to what the code does: update them when llmon starts storing something new, adds a third-party service or shows administrators more. Operator details come only from `VITE_LEGAL_*`.

## Verification

Build shared first. Run `npm run check`, `npm test`, `npm run build`. `npm run test:database` boots the built server against a throwaway `llmon_test_*` database on shared-mongo and drops it afterwards. `npm run verify:infrastructure` validates Compose, routing and the manifest with Yoster's discovery code. Never run tests against the production database.
