# Education plan

## ADDED Requirements

### Requirement: Recorded free focus beside the plan

A recorded free focus SHALL appear among the week's sessions as completed. It SHALL not count as planned time or toward the week's limit, and SHALL not block or be blocked by a session at the same time. It SHALL be editable and deletable but SHALL stay completed. It SHALL not be part of what a plan tells the model.

#### Scenario: Overlapping a planned session

- **WHEN** a free focus is recorded at the time of a planned session
- **THEN** both are stored, and the planned session can still be completed or moved

#### Scenario: Reopening refused

- **WHEN** a request sets a recorded free focus to not completed
- **THEN** the API refuses it
