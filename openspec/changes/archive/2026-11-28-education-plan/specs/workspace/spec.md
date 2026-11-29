# Spec Delta

## ADDED Requirements

### Requirement: Skill goals in the rail

The workspace rail SHALL list the learner's skill goals (skills with status Learning) under "Your skill goals", each opening that skill on the Skills page, followed by "Add skill". The narrow-screen menu SHALL show the same list.

#### Scenario: A new goal appears

- **WHEN** the learner sets a learning goal for German in a brief review
- **THEN** German appears under "Your skill goals" without reloading the page

#### Scenario: No goals yet

- **WHEN** the learner has no skill with status Learning
- **THEN** the rail shows only "Add skill" under "Your skill goals"
