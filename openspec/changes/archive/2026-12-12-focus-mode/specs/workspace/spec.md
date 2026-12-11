## MODIFIED Requirements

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
