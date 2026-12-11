# Spec Delta

## MODIFIED Requirements

### Requirement: Workspace navigation

The signed-in workspace SHALL offer Dashboard, Profile, Education Plan and Progress from a navigation rail, a menu on narrow screens and the keys 1 to 4. Each view SHALL have its own address. Profile SHALL be marked as the current view on each of its pages. A view without data SHALL show an empty state that names the next step. Addresses of the former Skills view SHALL keep working and lead to the matching Profile page.

#### Scenario: Navigate by key

- **WHEN** a signed-in learner presses 3 outside a text field
- **THEN** the Education Plan view opens and its address is shown in the browser

#### Scenario: Profile by key

- **WHEN** a signed-in learner presses 2 outside a text field
- **THEN** the Skills page of the Profile view opens at `/profile/skills`

#### Scenario: Profile stays current

- **WHEN** a learner opens the Experience page
- **THEN** the rail marks Profile as the current view

#### Scenario: New learner

- **WHEN** a learner without any data opens the Dashboard
- **THEN** it shows an empty state that suggests adding a project brief or a profile

#### Scenario: Signed-out access

- **WHEN** a signed-out visitor opens a workspace view address
- **THEN** llmon asks them to sign in and opens that view afterwards

### Requirement: Skill goals in the rail

The workspace rail SHALL list the learner's skill goals (skills with status Learning) under "Your skill goals", each opening that skill on the Profile's Skills page, followed by "Add skill", which opens the skill dialog on that page. The narrow-screen menu SHALL show the same list.

#### Scenario: A new goal appears

- **WHEN** the learner sets a learning goal for German in a brief review
- **THEN** German appears under "Your skill goals" without reloading the page

#### Scenario: No goals yet

- **WHEN** the learner has no skill with status Learning
- **THEN** the rail shows only "Add skill" under "Your skill goals"

#### Scenario: Open a goal

- **WHEN** the learner selects "Kubernetes" under "Your skill goals" while on the Roles page
- **THEN** the Skills page opens with "Kubernetes" shown
