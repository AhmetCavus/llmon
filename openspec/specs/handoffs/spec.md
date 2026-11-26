# assma and ellma

## Purpose

Bring in project context and share accepted learning sessions. Optional imports from assma and an explicit export to ellma.

## Requirements

### Requirement: assma and ellma

llmon SHALL support an independent profile and learning plan. When a connection is used, the learner shall see the items they are importing or exporting.

#### Scenario: Bring a project from assma

- **GIVEN** A project has been selected in assma.
- **WHEN** The learner imports its requirements into llmon.
- **THEN** The review associates each requirement with its originating project.

#### Scenario: Send the plan to ellma

- **GIVEN** The learner has reviewed the dates and times of the sessions.
- **WHEN** They confirm the export.
- **THEN** The chosen sessions retain their titles, dates and durations in the handoff.
