# workspace Specification

## Purpose

Defines llmon's public landing page and the signed-in workspace shell that hosts the Dashboard, Skills, Education Plan and Progress views, as shown in the design kit.

## Requirements

### Requirement: Landing page

llmon SHALL show a public landing page with the product introduction, the three "How your plan comes together" steps, the animated product demos with reduced-motion stills, and entries to sign in or register.

#### Scenario: Visitor opens llmon

- **WHEN** a signed-out visitor opens the llmon address
- **THEN** the landing page shows the introduction, the three steps, the demos and a way to open the workspace

#### Scenario: Reduced motion

- **WHEN** a visitor's system requests reduced motion
- **THEN** the demos show still images and do not animate

### Requirement: Workspace navigation

The signed-in workspace SHALL offer Dashboard, Profile, Education Plan, Progress and Materials from a navigation rail, a menu on narrow screens and the keys 1 to 5. Each view SHALL have its own address. Profile SHALL be marked as the current view on each of its pages. A view without data SHALL show an empty state that names the next step. Addresses of the former Skills view SHALL keep working and lead to the matching Profile page.

#### Scenario: Navigate by key

- **WHEN** a signed-in learner presses 3 outside a text field
- **THEN** the Education Plan view opens and its address is shown in the browser

#### Scenario: Profile by key

- **WHEN** a signed-in learner presses 2 outside a text field
- **THEN** the Skills page of the Profile view opens at `/profile/skills`

#### Scenario: Materials by key

- **WHEN** a signed-in learner presses 5 outside a text field
- **THEN** the Materials view opens at `/materials`

#### Scenario: Profile stays current

- **WHEN** a learner opens the Experience page
- **THEN** the rail marks Profile as the current view

#### Scenario: New learner

- **WHEN** a learner without any data opens the Dashboard
- **THEN** it shows an empty state that suggests adding a project brief or a profile

#### Scenario: Signed-out access

- **WHEN** a signed-out visitor opens a workspace view address
- **THEN** llmon asks them to sign in and opens that view afterwards

### Requirement: Theme

llmon SHALL offer a light and a dark theme on the landing page and in the workspace and SHALL remember the learner's choice on that device. Lime SHALL mark primary actions, mint completed learning and amber suggestions that need review.

#### Scenario: Switch theme

- **WHEN** a learner switches to the light theme and reloads the page
- **THEN** llmon opens in the light theme

### Requirement: Language

All interface text SHALL be available in English and German, and the learner SHALL be able to choose the language.

#### Scenario: Choose German

- **WHEN** a learner selects German
- **THEN** the landing page, workspace and account pages show German text

### Requirement: Keyboard shortcuts overview

Pressing ? outside a text field SHALL open an overview of the available keyboard shortcuts, and Esc SHALL close open dialogs.

#### Scenario: Open the overview

- **WHEN** a learner presses ? in the workspace
- **THEN** a dialog lists the shortcuts, and Esc closes it

### Requirement: Legal footer

The landing page and the workspace footer SHALL link to data privacy, terms and conditions, cookie settings and imprint. The imprint SHALL take the operator's details from configuration and SHALL state that details are missing until they are set.

#### Scenario: Imprint without operator details

- **WHEN** a visitor opens the imprint on an instance without operator details configured
- **THEN** the imprint states that the operator details are missing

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

### Requirement: Dialogs close only on purpose

A dialog SHALL close only by Esc, its close button or one of its own actions. A click or tap outside the dialog SHALL NOT close it and SHALL NOT discard what it shows.

#### Scenario: Click beside the plan builder

- **WHEN** a learner reviewing a plan preview clicks the dimmed page beside the dialog
- **THEN** the dialog stays open with its preview
