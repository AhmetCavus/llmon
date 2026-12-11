# Spec Delta

## MODIFIED Requirements

### Requirement: Skill records
Each skill SHALL have a name, optional aliases, a current level and a target level (Unassessed, New, Exploring, Practising, Independent, Advanced), a status (Needs review, Learning, Established, Deferred), an optional outcome, evidence (experience entries and a note), up to 8 milestones and its sources (CV import, project brief requirement, role, manual). Skill names SHALL be unique per learner, compared without case, spacing or accents.

#### Scenario: Duplicate name
- **WHEN** a learner adds "kotlin multiplatform" while "Kotlin Multiplatform" exists
- **THEN** llmon refuses the duplicate and offers to open the existing skill

### Requirement: Skills page
The Skills page SHALL list the learner's skills with name, source, current level, target level and status, filterable by All skills, Learning, Needs review, Established and, when present, Deferred. When suggestions need review, the page SHALL show how many and lead to the first one. It SHALL also list the learner's roles with their coverage, current roles under "Your roles" and target roles under "Aiming for", hiding an empty group, with an action to add a role.

#### Scenario: Filter to review
- **WHEN** a learner selects the Needs review filter
- **THEN** only skills with status Needs review are listed, each with a Review action

#### Scenario: Review line
- **WHEN** three skills need review
- **THEN** the page states "3 skills need your review" and its action opens the first of them

#### Scenario: Roles on the Skills page
- **WHEN** a learner has the target role "Platform Engineer" with 2 of 4 must-haves met
- **THEN** the Skills page lists it under "Aiming for" with "2 of 4 must-haves covered", and opening it shows its requirements

## ADDED Requirements

### Requirement: Skill milestones

A skill MAY have up to 8 milestones of up to 120 characters each, each either open or done. A milestone SHALL keep its identity when edited or reordered, and a done milestone SHALL record the date it was done. The skill dialog SHALL let the learner add, edit, reorder, tick and remove milestones. Ticking a milestone SHALL NOT change the skill's level.

#### Scenario: Tick a milestone

- **WHEN** the learner ticks "Deploy a service with a Helm chart" on "Kubernetes"
- **THEN** the milestone is saved as done with today's date and the skill's level is unchanged

#### Scenario: Reorder keeps identity

- **WHEN** the learner moves a done milestone to the top and edits its wording
- **THEN** it keeps its identity and its done date

### Requirement: Suggest skill details

The skill dialog SHALL offer "Suggest details" for a named skill when a model is available. The model suggests an outcome, aliases, up to 8 milestones for the target level and, where it fits, a certification goal. Each part SHALL be shown next to the current value and applied only when the learner accepts it, and saved only when the learner saves the skill.

#### Scenario: Accept milestones only

- **WHEN** the learner asks for details on "Terraform" and accepts the suggested milestones but not the outcome
- **THEN** the dialog shows the milestones and keeps the learner's outcome, and nothing is stored until Save

#### Scenario: Suggested certification

- **WHEN** the suggestion includes the certification "HashiCorp Terraform Associate" and the skill has no strategic goal
- **THEN** the dialog offers it as a certification goal, marked "Suggested by llmon – please check"

### Requirement: Skill details run in the background

Suggesting skill details SHALL run as a cancellable background model task with a per-account hourly limit. The model gets only the skill's name, aliases, current level and target level as marked data. Without a model, the action SHALL be unavailable with an explanation and every other part of the dialog SHALL keep working.

#### Scenario: Unreadable answer

- **WHEN** the model's answer does not fit the expected structure
- **THEN** the dialog says the suggestion could not be read and keeps the learner's values
