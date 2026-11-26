# Learning progress

## Purpose

Track finished sessions and the evidence they produce. Completed minutes, time by skill, session history and evidence notes.

## Requirements

### Requirement: Learning progress

llmon SHALL calculate completed learning time from finished sessions in the chosen period. A learner can attach evidence to the session where it was produced.

#### Scenario: Review the week

- **GIVEN** A 45-minute session has been completed.
- **WHEN** The learner opens the week containing that session.
- **THEN** The session contributes 45 minutes to the total and appears in the session history.

#### Scenario: Record an outcome

- **GIVEN** The learner has finished a working demo.
- **WHEN** They add a repository link or a note to the completed session.
- **THEN** The session retains its evidence for later review.
