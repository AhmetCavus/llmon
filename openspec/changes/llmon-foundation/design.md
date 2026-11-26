# Design

## Context

llmon has no application code yet. `docs/` holds the product source of truth: the concept, the draft spec, the UX PDF and screens, and the standalone prototype (`docs/prototype/`, vanilla JS, offline examples). ellma (`../elma`) and assma (`../assma`) are the reference implementations of the same foundation. Both are npm workspaces on `yappio@1.3.1` and `yappio-client@1.0.1` from the internal Verdaccio registry, run as three containers on `dev-proxy`, and are discovered by Yoster through `yappai.host.yaml`. ellma is the closest template, because it is a personal (single-owner) app with the full account and admin pattern. See proposal.md for scope.

## Goals / Non-Goals

**Goals:**

- Same structure, conventions and operational shape as ellma, so the apps stay interchangeable for maintainers and for Yoster.
- A workspace shell that later capability changes fill view by view, without touching the platform layer.
- The UI follows the design kit (layout, typography, colour roles, landing content, shortcuts), not ellma's visuals.

**Non-Goals:**

- No domain models or endpoints for skills, briefs, plans, sessions, evidence or handoffs.
- No assistant (Ollama) integration. The prototype's "Ask llmon" dock is left out until a dedicated change.
- No shared package between ellma, assma and llmon. Code is copied and adapted, as the siblings did.

## Decisions

### D1 Repository layout: copy ellma, rename to llmon

Workspaces `shared`, `server`, `web`, `admin`, plus `docker/`. Root scripts are identical to ellma's (`dev`, `build`, `check`, `test`, `test:database`, `format`, `verify:infrastructure`, `setup:environment`). Feature folders follow router → service → repository, and `platform/` holds `boundary.ts`, `access.ts`, `endpoint.ts`, `errors.ts`, `rateLimit.ts` and `yappio.ts`.
_Alternative:_ extract a common package from ellma. Rejected because it is a cross-repo refactor outside llmon's scope, and the siblings already diverge in places.

### D2 Names, ports and hosts

| Item                | Value                                                                   |
| ------------------- | ----------------------------------------------------------------------- |
| Yappio `appId` / DB | `llmon` on `shared-mongo` (production refuses another DB path)          |
| API prefix          | `/api/llmon` (account: `/api/llmon/account`, admin: `/api/llmon/admin`) |
| API port            | `4200` (ellma uses 4000 and assma 4100)                                 |
| Dev web / admin     | `5184` / `5185` (ellma 5180/5181, assma 5182/5183)                      |
| Containers          | `llmon-web`, `llmon-admin`, `llmon-api`                                 |
| Hosts               | `llmon.yappai.de`, `llmon-admin.yappai.de`, `llmon-api.yappai.de`       |
| Collections         | `Llmon*` prefix. This change adds only `LlmonAccountSecurity`           |

### D3 Accounts and security: port ellma's account module unchanged in behaviour

This covers `account/` (login, TOTP, backup codes, recovery, password change, `secrets.ts` seal/fingerprint), `requireAccount` as the single gate (full tokens only, `mfa` check, `sessionsValidFrom`), the boundary closing Yappio's `/password`, `/otp`, `/totp`, `/email`, `/authenticate/totp` and the security collection, and the same rate limits as ellma. `deleteUser` removes records by `ownerId` from a central list of llmon models. Later changes add their models to that list, and a test asserts that every `Llmon*` model is registered there.
_Why:_ this is proven code. Re-deriving it would add risk without product benefit.

### D4 Web app: React + Vite, no router or UI framework, design kit as reference

The visual layer is ported from `docs/prototype/*.css` (theme tokens, rail, cards, landing) into `web/src/styles.css`, using the Inter font, lime mark and demo GIF/PNG assets from `docs/prototype/assets` and `docs/brand`. Hash or path routing comes from a small `lib/router.ts` (ellma pattern), with routes `/`, `/dashboard`, `/skills`, `/education`, `/progress`, `/account`, auth and legal pages. The four views ship as empty-state pages. Theme persists in local storage, as in the prototype (`llmon-theme`).
_Alternative:_ ship the prototype HTML as is. Rejected because it is string-templated with seeded local data and cannot carry authenticated API state.

### D5 Copy in `shared/src/locales` (en, de)

All UI, mail and legal text lives in `shared`. A test enforces equal keys in `en` and `de`. The design kit is English only, so German texts are new translations and English stays authoritative.

### D6 Project GitHub link

The link is configured through `VITE_PROJECT_GITHUB_URL` at build time, mirroring `PROJECT_GITHUB_URL` in the prototype. When it is empty, the button opens the "llmon on GitHub… link will appear here" dialog. When it is set, it renders as `<a target="_blank" rel="noopener noreferrer" aria-label="llmon on GitHub">`. It appears in the landing header, landing footer and workspace footer (platform spec).

### D7 Admin site

This is ellma's `admin/` with `copy.admin` and `canManageAccount` in `shared`. It shows totals and accounts only.

### D8 Contributor setup and the private Yappio dependency

The README documents the following:

- `npm install --registry <NPM_REGISTRY>` and that Yappio packages need access to yappai's Verdaccio registry. This is the access prerequisite the platform spec requires.
- `.env.example` and `npm run setup:environment`.
- Dev and verification commands.

No public stub of Yappio is built. `docs/` remains linked from the README as the product reference.

## Risks / Trade-offs

- [Copied code drifts from ellma] → Keep file names and structure identical, so diffs against ellma stay readable. Note the origin in `AGENTS.md`.
- [Outside contributors cannot install without registry access] → State this plainly in the README (platform spec allows it). Revisit when Yappio is published.
- [Open registration without rate limit] → Same as ellma. Document it in README Notes and recommend Traefik rate limiting before public launch.
- [German copy not reviewed] → Mark the legal texts as "to be reviewed before public launch", as ellma does.

## Migration Plan

This is a greenfield deployment and has no data to migrate.

1. `npm run setup:environment` creates the DB user, `.env` and the Traefik file.
2. Point DNS and the tunnel at the three hosts.
3. Run `npm run verify:infrastructure`.
4. Start from Yoster.

Rollback means stopping the stack and removing the Traefik file. The `llmon` database can be dropped.

## Open Questions

- **Licence.** It is not selected yet (assma uses AGPL-3.0-only). Choosing it only changes `LICENSE`, the `license` field and the README. It must be decided before the repository is published, not before implementation.
- **Public repository URL.** Unknown. It is set later through `VITE_PROJECT_GITHUB_URL`, and no code changes are needed.
