## MODIFIED Requirements

### Requirement: Past periods are read-only

Sessions of a past period SHALL be readable, but only their evidence SHALL be changeable. Adding and completing a session SHALL stay limited to the current week; moving, resizing, rewording or deleting one SHALL stay limited to the current and next week. A request for a period that starts after the learner's current period SHALL be refused.

#### Scenario: Past session

- **WHEN** the learner opens a completed session from three weeks ago in Progress
- **THEN** they can edit its evidence, but not its day, time, duration or state

#### Scenario: Future period

- **WHEN** a request asks for next month's sessions
- **THEN** llmon refuses it as invalid input
