# Spec Delta

## MODIFIED Requirements

### Requirement: Materials view

The Materials view SHALL have three pages, Notes, Cards and Q&A, and SHALL open on Notes. Notes SHALL list materials with label, excerpt, tags, skills, roles, session and number of pages, and SHALL filter by skill, role and tag; filters combine. Cards SHALL list learning cards and start learning with those shown. Q&A SHALL list questions and start the quiz with those shown. Both SHALL filter by skill, show how many are due, and let the learner add, edit and delete. Lists SHALL be newest first. The page and its filters SHALL be kept in the address.

#### Scenario: Filter by skill

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" in Materials
- **THEN** only materials assigned to Kotlin Multiplatform are listed, and the address carries the filter

#### Scenario: Combined filters

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" and the tag "exam"
- **THEN** only materials assigned to that skill and tagged "exam" are listed

#### Scenario: Cards of a skill

- **WHEN** the learner opens Cards, chooses the skill "Kubernetes" and starts learning with all cards
- **THEN** it holds the Kubernetes cards only

#### Scenario: Questions of a skill

- **WHEN** the learner opens Q&A and chooses the skill "Kubernetes"
- **THEN** only questions of Kubernetes are listed, and the quiz asks only these
