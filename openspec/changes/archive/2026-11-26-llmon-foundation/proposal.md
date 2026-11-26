# Proposal

## Why

llmon exists only as a design kit (`docs/`): a standalone prototype with offline examples and draft capability specs. Before any learning feature (skill review, education plan, progress, handoffs) can be built for real, llmon needs the same running application foundation that ellma and assma already use: a Yappio server, accounts, a web workspace, an admin site and Yoster hosting. Building it once, now, lets every later capability change add domain logic only.

## What Changes

- New npm-workspace repository layout matching ellma and assma: `shared`, `server`, `web`, `admin`, `docker`, plus `yappai.host.yaml`.
- Yappio server (`yappio@1.3.1`) with llmon's own API under `/api/llmon`, a boundary in front of Yappio's generic API, and account-scoped storage on `shared-mongo` (database `llmon`).
- Accounts following ellma: registration, sign-in through llmon's own endpoint, password change, optional two-factor sign-in, password recovery by email, and account deletion that removes all of the learner's records.
- Web app (React + Vite) implementing the prototype's landing page and workspace shell: Dashboard, Skills, Education Plan and Progress as navigable views with empty states, theme switching, keyboard navigation, and the lime/mint/amber colour roles from the design kit.
- Project GitHub link in the landing header, landing footer and workspace footer, driven by one configuration value, with the "forthcoming" explanation while it is unset (implements the existing `platform` requirement).
- Separate admin site for accounts with the admin or root role: totals and account management, never learning content.
- Legal footer (privacy, terms, cookie settings, imprint) as in ellma, with operator details from configuration.
- Contributor documentation: README with setup, Yappio package access through the private registry, configuration, and verification commands; `.env.example` without secrets.
- Docker Compose stack (`llmon-web`, `llmon-admin`, `llmon-api`) on `dev-proxy`, environment setup script, Traefik route and infrastructure verification, as in ellma.

Out of scope (later changes): skill review, education planning, learning progress, assma/ellma handoffs, and the "Ask llmon" assistant.

## Capabilities

### New Capabilities

- `accounts`: how a learner creates, signs in to, secures, recovers and deletes an llmon account, and how account scoping protects their records.
- `administration`: the separate admin site, through which administrators manage accounts without seeing learning content.
- `workspace`: the public landing page and the signed-in workspace shell (navigation between the four views, theme, language, keyboard shortcuts, legal footer).

### Modified Capabilities

None. The existing `platform` requirements (project source access, open-source application, Yappio foundation) are implemented by this change without changing their text.

## Impact

- New code in `shared/`, `server/`, `web/`, `admin/` and `docker/`; new root `package.json`, `tsconfig*.json`, `.env.example`, `.gitignore`, prettier config, `README.md` (replacing the one-line stub), `AGENTS.md` and `yappai.host.yaml`.
- Dependencies: `yappio` and `yappio-client` from the internal Verdaccio registry; React, Vite, zod, Express (through Yappio), as used by ellma.
- Infrastructure: a new `llmon` database and user on `shared-mongo`, a Traefik dynamic file for `llmon.yappai.de`, `llmon-admin.yappai.de` and `llmon-api.yappai.de`, and Yoster discovery of the new manifest.
- `docs/` stays the product source of truth and is not changed. The prototype remains as the design reference.
- Publication is still blocked until the licence is selected (see design.md, Open Questions).
