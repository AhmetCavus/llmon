# Design

## Context

- **Routing:** the workspace routes by address alone (`web/src/lib/router.ts`):
  - `WORKSPACE_VIEWS` (`dashboard`, `skills`, `education`, `progress`) drives the rail, the keys `1`–`4`, the page titles and `isSignedInPath`;
  - a brief's review is matched by `BRIEF_PATH` (`/skills/briefs/<id>`);
  - `App.tsx` turns any unknown signed-in path into `/dashboard`, and `signInFor` keeps only paths that `isSignedInPath` accepts.
- **The Skills page:** `pages/SkillsPage.tsx` renders the register, review line, filters, bulk bar, `RoleList`, `BriefList` and `ExperienceList` in one page, and owns the open dialog (`skill`, `experience`, `import`, `brief`, `role`). It reads `?skill=<id>` and `?add=skill` and clears them with `navigate("/skills", { replace: true })`.
- **Hard-coded `/skills` links:** they live in `Shell.tsx` (goals, "Add skill"), `DashboardPage`, `EducationPage`, `BriefReviewPage`, `BriefDialog` (`/skills/briefs/<id>?job=…`) and `assistant.tsx`.
- **Assistant page and targets:** `assistant.tsx` derives the assistant page from the path. `ASSISTANT_PAGES` and `NAVIGATION_TARGETS` (shared) name `skills`. The server's `assistant.context.ts` and `assistant.prompt.ts` switch on those names.
- **Constraints:**
  - colours only through the roles in `app.css`;
  - EN/DE keys stay equal;
  - single-key shortcuts use `isPlainShortcut`;
  - `docs/` is not edited.

## Goals / Non-Goals

**Goals:**
- Profile pages as plain addresses that the existing router handles, with no router library.
- One source of truth for the Profile pages and their paths, used by the tabs, the redirects, links and the assistant.
- Keep each list component as it is (`RoleList`, `BriefList`, `ExperienceList`); only where they are mounted changes.

**Non-Goals:**
- No new keyboard shortcuts for tabs. The keys `1`–`4` stay views; tabs are reached with Tab and arrow keys.
- No changes to API routes other than the assistant's page names, and no data migration.
- No change to what Dashboard shows.

## Decisions

### Profile pages as sub-paths of one view

The path rules (`PROFILE_PAGES`, `profilePath`, `PROJECT_PATH`, `legacyPath`) live in `shared/src/profilePaths.ts`, so `shared/tests` can test them; the web has no test runner. `router.ts` re-exports them.

`WORKSPACE_VIEWS` becomes `dashboard`, `profile`, `education`, `progress`.

A new `PROFILE_PAGES = ["skills", "roles", "projects", "experience"]` maps to paths with `profilePath(page, query?)`: every page is `/profile/<page>`, so all four sit at the same depth and are matched the same way. `/profile` alone is accepted and forwarded to `/profile/skills` (see the redirects), and the rail and key `2` link straight to `/profile/skills`.

`PROJECT_PATH` (`/profile/projects/<24 hex>`) replaces `BRIEF_PATH`.

`isSignedInPath` accepts the four page paths and `PROJECT_PATH`. `viewOf` already maps `/profile/...` to `profile` through its prefix rule, so the rail marks Profile on every page.

*Alternative:* query tabs (`/profile?tab=roles`). Rejected: the spec wants a separate address per page, and query parameters are already used for `skill`, `add` and `job`.

### `ProfilePage` shell with tab links, four page components

`ProfilePage` contains:

- the shared head: the "Profile" title and one lead;
- the tab bar;
- the page for the current path.

The tab bar is a `<nav>` with links that use `aria-current="page"`, not ARIA `tablist`, because each tab is a navigation to an address. Arrow keys move focus between the links, and the links keep the `linkHandler` behaviour, so Ctrl/⌘-click opens a new tab.

The pages are split out of `SkillsPage`: `SkillsTab`, `RolesTab`, `ProjectsTab` and `ExperienceTab`. Each owns its head action, its empty state and its dialogs.

The first-steps empty state for a learner with no data stays on `SkillsTab`, where the Profile opens. The other tabs show their own empty states, each naming its add action.

*Alternative:* one page that hides the sections. Rejected: the open dialog state and the query handling would stay tangled.

### Deep links

- One skill: `/profile/skills?skill=<id>`; the rail's "Add skill": `/profile/skills?add=skill`. Both are handled as today.
- One role: `/profile/roles?role=<id>`. The Roles page opens the `RoleDialog` for that id and clears the query with a replace. An unknown id clears the query and opens nothing.
- Sources: `sourceLabel` becomes a small `SourceLink` component in `parts.tsx`. Brief sources link to `PROJECT_PATH`, role sources to the role link, and CV or experience sources to `/profile/experience`.

### Redirects from old addresses in one place

`legacyPath(path, search)` maps old addresses to new ones and returns `null` for anything else:

- `/skills` and `/profile` → `/profile/skills`;
- `/skills/briefs/<id>` → `/profile/projects/<id>`;
- the query is kept.

Two places use it:

1. `Routes` runs it first and calls `navigate(next, { replace: true })`. This happens before the "unknown path → Dashboard" rule, so it does not apply until the session has settled.
2. `afterSignIn` and `signInFor` map `next` through it, so `/login?next=%2Fskills` returns to `/profile/skills`.

*Alternative:* nginx rewrites. Rejected: the dev server and the tests would not see them, and the old query (`job`) must survive.

### Assistant pages

- `ASSISTANT_PAGES` becomes `dashboard`, `profile`, `roles`, `projects`, `experience`, `brief`, `education`, `progress`, `account`. Here `profile` means the Skills page.
- `NAVIGATION_TARGETS` adds `roles`, `projects` and `experience`, and renames `skills` to `profile`. The web maps each target to its path with `profilePath`.
- `assistant.context.ts` picks the context by page:
  - `profile`: skills, as `skills` does today;
  - `roles`: roles with requirement lines and the `roleCoverage` figures (`assistant.lines.ts`, free of data access so it can be tested);
  - `projects`: brief titles with decided/total counts;
  - `experience`: experience lines;
  - `brief`: unchanged.
- `add_skill` and `set_skill_status` are offered only on `profile`, as `useAssistantPage` already decides.
- The conversation in session storage may hold an old `skills` view. Requests always send the current view, so nothing stored needs migrating.

### Copy

- `nav.skills` becomes `nav.profile`: "Profile" / "Profil".
- `views.skills` becomes `views.profile`, with a `tabs` object for the four labels and a head per page.
- The shortcut overview reads "Dashboard, Profile, Education Plan, Progress".
- Where the interface names a brief as a thing, "project brief" becomes "project" / "Projekt": the tab, the Projects heading, "Add project", "Back to Projects" and the Dashboard's section and button. Dialog explanations keep "brief" where they describe the description field.
- The legal texts are checked for "Skills page" or "Seite Fähigkeiten" and updated.

### Styling

A `.profile-tabs` bar in `app.css`:

- an underline indicator in `--secondary` for the current tab;
- the needs-review count as an amber chip, which reuses `edu-tag review`;
- other counts in `--sub`;
- horizontal scrolling inside the bar on narrow screens, never on the page.

## Risks / Trade-offs

- [Old links in sent emails or bookmarks] → `legacyPath` keeps them working. Its tests cover each old form, including `?job`.
- [The assistant's page names are a shared contract between web and API, deployed together] → `assistantViewSchema` rejects an unknown page. During a rolling deploy an old web build could send `skills`, so `skills` is accepted as an alias for `profile` for one release and dropped afterwards (noted in tasks).
- [Splitting `SkillsPage` may break behaviour such as the bulk bar or the `?skill` highlight] → the browser check covers the Skills page's existing flows before and after.
- [The landing tour shows the old Skills page] → re-record it as the last task, after the screens are final.
- [The sign-in redirect sometimes landed on `/dashboard`] → reproduced: in development React's StrictMode ran the session's start effect twice, and the second run ended "starting" while the first still read the account. `useSession` now runs one start per page load.

## Migration Plan

No data migration is needed. Deploy web and API together; the `skills` alias covers a mixed window. To roll back, deploy the previous build: old addresses work again, and `/profile` addresses fall back to the Dashboard.
