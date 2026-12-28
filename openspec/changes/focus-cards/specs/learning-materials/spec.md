# Spec Delta

## MODIFIED Requirements

### Requirement: Materials view

The Materials view SHALL have two pages, Notes and Cards, and SHALL open on Notes. Notes SHALL list the learner's materials, newest first, with label, a short excerpt, tags, the assigned skills and roles, the session they were made in and the number of pages. It SHALL filter by skill, by role and by tag; filters combine, so only materials matching all chosen filters show. Cards SHALL list the learner's learning cards, newest first, with key, description, skill and experience entry, SHALL filter by skill, SHALL show how many of them are due, and SHALL let the learner add, edit and delete cards and start a quiz with those shown. The page and its filters SHALL be kept in the address.

#### Scenario: Filter by skill

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" in Materials
- **THEN** only materials assigned to Kotlin Multiplatform are listed, and the address carries the filter

#### Scenario: Combined filters

- **WHEN** the learner chooses the skill "Kotlin Multiplatform" and the tag "exam"
- **THEN** only materials assigned to that skill and tagged "exam" are listed

#### Scenario: Cards of a skill

- **WHEN** the learner opens Cards, chooses the skill "Kubernetes" and starts a quiz with all cards
- **THEN** the quiz holds the Kubernetes cards only
