# Education planning

## Purpose

Build a prioritised plan within the learner’s time budget. Skill targets, resources, credential recommendations and learning sessions.

## Requirements

### Requirement: Education planning

llmon SHALL propose sessions with a goal, priority, duration and intended outcome. Resource and certificate recommendations shall identify the provider and explain how the recommendation supports the goal.

#### Scenario: Turn a skill goal into practice

- **GIVEN** The learner selects a target skill and states their available time.
- **WHEN** They generate a plan.
- **THEN** The plan places prioritised sessions within that time and states what the learner can demonstrate.

#### Scenario: Evaluate a credential

- **GIVEN** A project names a professional certificate.
- **WHEN** A credential is suggested in the plan.
- **THEN** The recommendation identifies the issuer, links to the source and explains its relevance to the requirement.
