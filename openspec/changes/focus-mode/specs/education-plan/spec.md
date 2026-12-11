## ADDED Requirements

### Requirement: Focus from the week

Each open session in the Education Plan's session list SHALL offer Focus as an icon button named "Focus", next to its edit button. Neither button SHALL cover the session's day and time. Completed sessions SHALL NOT offer Focus.

#### Scenario: Start a focus

- **WHEN** the learner chooses Focus on an open session in the week
- **THEN** that session opens in Focus

#### Scenario: Completed session

- **WHEN** a session in the list is complete
- **THEN** it shows as Done and offers no Focus button

### Requirement: Deleting a session keeps its materials

Deleting a session SHALL keep the materials made in its Focus; they lose only the link to the session. When the session has materials, the confirmation SHALL say that they stay in Materials.

#### Scenario: Delete a session with notes

- **WHEN** the learner deletes a session with two notes and confirms
- **THEN** the session is gone and both notes remain in Materials without a session
