# Tasks

## 1. Paths and copy

- [ ] 1.1 Create `shared/src/profilePaths.ts` and export it from `index.ts`:
  - `PROFILE_PAGES` (`skills`, `roles`, `projects`, `experience`);
  - `profilePath(page, query?)`;
  - `PROJECT_PATH` (`/profile/projects/<24 hex>`);
  - `legacyPath(path, search)`: `/skills` and `/profile` → `/profile/skills`, `/skills/briefs/<id>` → `/profile/projects/<id>`, query kept, `null` otherwise.

  Verify with `shared/tests/profilePaths.test.ts`: `profilePath` gives `/profile/<page>` for all four pages, every old form, bare `/profile` with a query (bare, `?skill=`, `?add=skill`, a brief with `?job=`), an unrelated path returning `null`, and a malformed brief id not matching.
- [ ] 1.2 Rename the copy in `en.ts` and `de.ts`:
  - `nav.skills` → `nav.profile` ("Profile" / "Profil"), `views.skills` → `views.profile`, with `tabs` (four labels), a head (title, lead, add action) and an empty state per page;
  - the shortcut overview "Dashboard, Profile, Education Plan, Progress";
  - "project brief" → "project" where the interface names the thing (Projects heading, "Add project", "Back to Projects", the Dashboard's section and button);
  - check `copy.legal` for "Skills page" / "Seite Fähigkeiten" and update it.

  Verify that the locale key test passes and that `npm run check` passes (the web still compiles against the renamed keys after 2.x).

## 2. Router and Profile pages

- [ ] 2.1 In `web/src/lib/router.ts`:
  - set `WORKSPACE_VIEWS` to `dashboard`, `profile`, `education`, `progress`;
  - `isSignedInPath` accepts the four page paths and `PROJECT_PATH`; `BRIEF_PATH` is replaced by `PROJECT_PATH` everywhere;
  - `signInFor` and `afterSignIn` map old addresses through `legacyPath`.

  In `App.tsx`, `Routes` redirects old addresses first, with `replace`, and only after the session has settled. Verify in the browser: `/skills/briefs/<id>?job=x` opens the review at `/profile/projects/<id>?job=x` with no history entry back to the old address, and `/login?next=%2Fskills` returns to `/profile/skills` after sign-in; the rail and key `2` open `/profile/skills`.
- [ ] 2.2 Split `pages/SkillsPage.tsx` into `pages/ProfilePage.tsx` (head, tab bar, page by path) and `pages/profile/SkillsTab.tsx`, `RolesTab.tsx`, `ProjectsTab.tsx` and `ExperienceTab.tsx`:
  - each tab owns its head action, empty state and dialogs;
  - the first-steps empty state shows while the learner has no data at all;
  - `?skill=` and `?add=skill` keep working on `/profile/skills`; `/profile/roles?role=<id>` opens that role, and an unknown id clears the query.

  Verify in the browser: each tab's address, Back between tabs, Ctrl-click opens a tab in a new browser tab, and the Skills page's filters, bulk bar, review line and `?skill=` highlight behave as before.
- [ ] 2.3 Add the tab bar: a `<nav>` of links with `aria-current="page"`, arrow-key focus movement, counts per tab, and the needs-review count as the amber `edu-tag review` chip on Skills. Style `.profile-tabs` in `app.css` with role tokens only (`--secondary` underline for the current tab, `--sub` counts), scrolling inside the bar on narrow screens. Verify in the browser in dark, light and at 390 px wide, with no horizontal page scroll; counts update after saving a role without a reload.
- [ ] 2.4 Update every link to the old Skills view:
  - `Shell.tsx`: rail label "Profile", goals → `/profile/skills?skill=<id>`, "Add skill" → `/profile/skills?add=skill`;
  - `DashboardPage`, `EducationPage`, `BriefReviewPage` (back link to Projects) and `BriefDialog` (`PROJECT_PATH`);
  - skill sources become links (`SourceLink` in `parts.tsx`): brief → its review, role → `/profile/roles?role=<id>`, CV or experience → `/profile/experience`.

  Verify that `grep -rn '"/skills' web/src` returns nothing, and check in the browser: a role source opens that role, a deleted role's link opens the Roles page without an error, and the rail marks Profile on all four pages and on a project's review.

## 3. Assistant

- [ ] 3.1 In `shared/src/assistant.ts`, set `ASSISTANT_PAGES` (`profile`, `roles`, `projects`, `experience` instead of `skills`) and `NAVIGATION_TARGETS` (`profile`, `roles`, `projects`, `experience`). Accept `skills` as an alias of `profile` in `assistantViewSchema` and `NAVIGATION_TARGETS` parsing for one release, with a comment to drop it. In `web/src/lib/assistant.tsx`, derive the page from the path, and map the targets to paths with `profilePath`. Verify that `shared/tests/assistant.test.ts` covers each new page, the `skills` alias and an unknown page being refused.
- [ ] 3.2 In `server/src/assistant/`, give each page its context:
  - `profile`: skills;
  - `roles`: roles with requirement lines and `roleCoverage`;
  - `projects`: briefs with decided/total;
  - `experience`: experience lines;
  - `brief`: unchanged.

  Update the prompt's page list and targets. `add_skill` and `set_skill_status` are offered only on `profile` (the Skills tab registers them with `useAssistantPage`). Verify with `server/tests/prompts.test.ts` cases for the roles and experience context, and an integration case where a `navigate` to `experience` is kept and `add_skill` from `roles` is dropped.

## 4. Docs, tour and checks

- [ ] 4.1 Update `AGENTS.md` and `README.md`:
  - `AGENTS.md`: the four views (Dashboard, Profile, Education Plan, Progress), the Profile pages and `profilePaths.ts`, `PROJECT_PATH` instead of `BRIEF_PATH` (`/profile/projects/<id>`), the redirects from old addresses, and the assistant's pages;
  - `README.md`: the Workspace and Skills rows.

  Verify that Prettier passes.
- [ ] 4.2 Re-record the landing tour (`web/public/tour`) with the sample profile and the stub model, so it shows the Profile view and its tabs. Verify that the landing page loads the new GIFs and the reduced-motion stills.
- [ ] 4.3 Run `npm run check`, `npm test`, `npm run build`, `npm run test:database` and `npm run verify:infrastructure`, plus a browser pass over all four Profile pages, a project's review, the redirects and the assistant opening the Experience page. Verify that all pass, apart from failures that existed before this change, which are reported.

## Workflow follow-up

- Archive `roles-and-auto-detect` before applying this change: this change's `skill-profile` delta modifies the "Skills page" requirement as that change leaves it.
- In the release after this one, drop the `skills` alias from the assistant contract.
