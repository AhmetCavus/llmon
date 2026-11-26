# Skill review

## Purpose

Compare a project requirement with the learner’s experience. Project requirements, profile evidence and learner decisions.

## Requirements

### Requirement: Skill review

llmon SHALL show the source requirement and available profile evidence together. The learner can confirm prior experience, choose a learning goal or skip a suggestion.

#### Scenario: A skill is missing from the CV

- **GIVEN** A project asks for KMP camera integration and the CV mentions native camera work.
- **WHEN** The learner opens the suggested skill gap.
- **THEN** The review displays both pieces of evidence and leaves the decision to the learner.

#### Scenario: The learner has already used the skill

- **GIVEN** The learner can describe relevant prior work.
- **WHEN** They add that evidence and confirm their current level.
- **THEN** The Skills page reflects the update and the suggestion no longer needs review.
