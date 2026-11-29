## ADDED Requirements

### Requirement: Dialogs close only on purpose

A dialog SHALL close only by Esc, its close button or one of its own actions. A click or tap outside the dialog SHALL NOT close it and SHALL NOT discard what it shows.

#### Scenario: Click beside the plan builder

- **WHEN** a learner reviewing a plan preview clicks the dimmed page beside the dialog
- **THEN** the dialog stays open with its preview
