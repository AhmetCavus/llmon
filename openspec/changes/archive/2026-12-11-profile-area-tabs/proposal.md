# Proposal

## Why

The Skills view now holds four different things: the skill register, roles, project briefs and experience. Each has its own list, dialog and actions, and the page header carries three "Add" buttons. Learners have to scroll past roles and briefs to reach their experience, and it is no longer clear what the page is about. Splitting it into four pages with their own addresses, under one rail item called "Profile", gives each part room without making the rail longer.

## What Changes

- **BREAKING (addresses):** the workspace view "Skills" becomes "Profile", with four pages shown as tabs:
  - Skills: `/profile/skills`, with the skill register, filters, bulk actions and the review line;
  - Roles: `/profile/roles`, with current and target roles and their coverage;
  - Projects: `/profile/projects`, with project briefs; a brief's review moves from `/skills/briefs/<id>` to `/profile/projects/<id>`;
  - Experience: `/profile/experience`, with experience entries and CV import.
- `/profile` on its own leads to `/profile/skills`.
- Old addresses (`/skills`, `/skills?skill=…`, `/skills?add=…`, `/skills/briefs/<id>`, and `next=/skills…` after sign-in) lead to their new place, so bookmarks and links keep working.
- The rail keeps four views and the keys `1`–`4`: Dashboard, Profile, Education Plan, Progress. "Profile" stays active on all four pages. "Your skill goals" and "Add skill" open the Skills page.
- Each page has its own heading, lead, "Add" action and empty state. When the learner has no data at all, the Skills page keeps the current first-steps empty state.
- Each tab shows a count; the Skills tab also shows how many skills need review.
- Links across pages keep working: a skill's source opens the role, project or experience it came from, and the Dashboard's links open the right page.
- In the interface, project briefs are called "projects" (tab, headings, buttons). The dialog keeps explaining that a project is described by its brief.
- The assistant knows which page is open. It gets that page's records as context, offers that page's services and can open any of the four pages.
- The landing tour is re-recorded, because it shows the Skills page.

Out of scope: new data, new API endpoints (except the assistant's page names), and changes to what roles, briefs or experience do. `docs/` is not edited.

This change depends on `roles-and-auto-detect` and is applied after it is archived, because it moves the roles list that change added to the Skills page.

## Capabilities

### New Capabilities

- `profile-area`: the Profile view's four pages, their addresses, tabs, counts, empty states, redirects from the old Skills addresses, and what the assistant sees and offers on each page.

### Modified Capabilities

- `workspace`: "Workspace navigation" names Profile instead of Skills and keeps old addresses working. In "Skill goals in the rail", the goals open the skill on the Profile's Skills page.
- `skill-profile`: "Skills page" no longer lists roles; they move to the Roles page.
- `skill-review`: "Project briefs" are added from the Dashboard or the Projects page, and a brief's review opens under Profile.

## Impact

- **Web:**
  - `lib/router.ts` (`WORKSPACE_VIEWS`, `BRIEF_PATH`, redirects, sign-in `next`), `App.tsx` and `components/Shell.tsx` (rail label, goal links);
  - `pages/SkillsPage.tsx` split into a `ProfilePage` with tab navigation and four page components;
  - `BriefReviewPage`, `BriefDialog`, `DashboardPage`, `EducationPage`, `components/learn/parts.tsx` (source links), `lib/assistant.tsx` (page from address);
  - `styles/app.css` (tab bar, role tokens only).
- **Shared:**
  - `assistant.ts`: `ASSISTANT_PAGES` and `NAVIGATION_TARGETS` change (`skills` becomes `profile`, and `roles`, `projects`, `experience` are added);
  - EN/DE copy: rail label, tabs, page heads, "project brief" wording and the shortcut overview.
- **Server:** `assistant/` context and prompt per page. No other API or data changes.
- **Docs and tour:** `AGENTS.md` (four views, `BRIEF_PATH`, assistant pages), `README.md`, and a re-recorded landing tour in `web/public/tour`.
