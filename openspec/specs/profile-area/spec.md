# profile-area Specification

## Purpose

Groups everything the learner says about themselves in one Profile view with four pages shown as tabs (Skills, Roles, Projects and Experience), each at its own address, with its own head actions and empty state, links between the pages, redirects from the former Skills addresses, and assistant context and actions for each page.

## Requirements

### Requirement: Profile pages

The Profile view SHALL consist of five pages, shown as tabs in this order: Skills, Roles, Knowledge, Projects and Experience. Each page SHALL have its own address: `/profile/skills`, `/profile/roles`, `/profile/knowledge`, `/profile/projects` and `/profile/experience`. A project brief's review SHALL open at `/profile/projects/<id>`. The address `/profile` SHALL lead to `/profile/skills`, keeping its query, without an extra history entry.

#### Scenario: Profile without a page

- **WHEN** a signed-in learner opens `/profile`
- **THEN** the Skills page opens at `/profile/skills`, and Back does not return to `/profile`

#### Scenario: Open a page directly

- **WHEN** a signed-in learner opens `/profile/experience`
- **THEN** the Experience page is shown with the Experience tab marked as current

### Requirement: Tab navigation

Switching tabs SHALL change the address, so the browser's back button returns to the previous page and each page can be bookmarked or opened in a new tab. The tab of the open page SHALL be marked as current, and the tabs SHALL be reachable by keyboard.

#### Scenario: Open a tab

- **WHEN** a learner on the Skills page selects the Roles tab
- **THEN** the address becomes `/profile/roles`, the Roles page shows the learner's roles, and Back returns to the Skills page

### Requirement: What each page holds

- The Skills page SHALL hold the skill register, its filters, the bulk actions and the review line.
- The Roles page SHALL list the learner's roles with their coverage, current roles under "Your roles" and target roles under "Aiming for", hiding an empty group.
- The Knowledge page SHALL hold the learner's knowledge items and their filters.
- The Projects page SHALL list the learner's project briefs with their review state.
- The Experience page SHALL list experience entries and offer the CV import.

#### Scenario: Roles in their place

- **WHEN** a learner holds the role "Android Developer" and aims for "Platform Engineer"
- **THEN** the Roles page lists the first under "Your roles" and the second under "Aiming for"

#### Scenario: Knowledge in its place

- **WHEN** a learner has the skill "Android Development" and the item "MVVM"
- **THEN** the Skills page lists only the skill, and the Knowledge page lists only the item

### Requirement: Page heads and empty states

Each page SHALL have its own heading, a short lead and its own add action: add skill, add role, add knowledge, add project or add experience. A page without records SHALL show an empty state that names its next step. When the learner has no skills, roles, knowledge, projects or experience at all, the Skills page SHALL show the first-steps empty state, which offers the CV import, a project and a skill.

#### Scenario: Empty Roles page

- **WHEN** a learner with skills but no roles opens the Roles page
- **THEN** it explains what roles are for and offers "Add role"

#### Scenario: Only the actions of the open page

- **WHEN** a learner opens the Projects page
- **THEN** the page offers "Add project" and does not offer adding a role or experience

### Requirement: Tab counts

Each tab SHALL show how many records its page holds. The Skills tab SHALL also show how many skills need review, when any do. The counts SHALL follow changes without reloading the page.

#### Scenario: A count changes

- **WHEN** the learner saves a role while the Roles tab shows 1
- **THEN** the Roles tab shows 2

#### Scenario: Skills to review

- **WHEN** three skills need review
- **THEN** the Skills tab shows that three need review, and the review line on the Skills page leads to the first of them

### Requirement: Links between the pages

A skill's source SHALL link to where it came from:

- a project brief's requirement opens that brief's review;
- a role opens that role on the Roles page;
- a CV import or an experience entry opens the Experience page.

Links from the Dashboard, the Education Plan and the rail SHALL open the matching Profile page, and a link to one skill SHALL open the Skills page with that skill shown. A skill or role named on a knowledge item SHALL open that record on its page, and an item named on a role SHALL open on the Knowledge page. A link to a record that no longer exists SHALL open its page without an error.

#### Scenario: Follow a role source

- **WHEN** the learner selects the source "Role · Platform Engineer" of the skill "Kubernetes"
- **THEN** the Roles page opens with "Platform Engineer" open

#### Scenario: Deleted role

- **WHEN** a link names a role that the learner has deleted
- **THEN** the Roles page opens without opening a role and without an error

#### Scenario: From an item to its skill

- **WHEN** the learner selects "Android Development" on the item "MVVM"
- **THEN** the Skills page opens with "Android Development" shown

### Requirement: Old Skills addresses

Addresses of the former Skills view SHALL lead to their new place without an error and without an extra history entry:

- `/skills` leads to `/profile/skills`;
- `/skills?skill=<id>` and `/skills?add=skill` keep their query on `/profile/skills`;
- `/skills/briefs/<id>` leads to `/profile/projects/<id>` and keeps its query.

A sign-in that was asked for from an old address SHALL return to the new one.

#### Scenario: Old bookmark

- **WHEN** a signed-in learner opens `/skills/briefs/<id>?job=<job>`
- **THEN** the brief's review opens at `/profile/projects/<id>?job=<job>`, and Back does not return to the old address

#### Scenario: Old address while signed out

- **WHEN** a signed-out visitor opens `/skills` and signs in
- **THEN** llmon opens `/profile/skills`

### Requirement: Assistant context on the Profile pages

The assistant SHALL know which Profile page is open and SHALL get that page's records as context:

- the Skills page gets the skills;
- the Roles page gets the roles with their requirements and coverage;
- the Knowledge page gets the knowledge items with their type, state, note and links;
- the Projects page gets the briefs with their review state;
- the Experience page gets the experience entries;
- a brief's review keeps its current context.

#### Scenario: Ask about coverage

- **WHEN** a learner on the Roles page asks which must-haves of "Platform Engineer" are still open
- **THEN** the assistant answers from that role's requirements and coverage

#### Scenario: Ask about open knowledge

- **WHEN** a learner on the Knowledge page asks what they still have to learn for "Android Development"
- **THEN** the assistant answers from the To learn and Learning items of that skill

### Requirement: Assistant actions on the Profile pages

The assistant SHALL offer adding a skill and setting a skill's learning status only on the Skills page. It SHALL be able to open each of the five pages.

#### Scenario: No skill actions on the Roles page

- **WHEN** a learner on the Roles page asks the assistant to add the skill "Go"
- **THEN** the assistant does not offer to add it there, and offers to open the Skills page instead

#### Scenario: Open a page

- **WHEN** a learner on the Dashboard asks the assistant to show their experience
- **THEN** the assistant offers to open the Experience page and, once accepted, opens it
