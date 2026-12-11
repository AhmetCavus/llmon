# Spec Delta

## MODIFIED Requirements

### Requirement: Plans use the learner's context

A plan request SHALL give the model the meaning of each skill level, and also:
- the learner's experience entries related to the goal;
- the brief review's verdict and note for the requirements behind the goal;
- the learner's Established skills;
- the sessions already completed for this goal;
- the goal's open milestones, in their order.

It SHALL include nothing of another learner.

#### Scenario: Continue instead of restarting

- **WHEN** the learner completed two sessions for a goal last week and builds a new plan for it
- **THEN** the model is told those sessions' titles and outcomes and asked to continue from them

#### Scenario: Existing experience is used

- **WHEN** the goal's brief review cites an Android CameraX experience entry
- **THEN** that entry is part of the request, so the plan need not teach Android camera basics

#### Scenario: Open milestones guide the plan

- **WHEN** the goal "Kubernetes" has the done milestone "Run a local cluster" and the open milestone "Deploy a service with a Helm chart"
- **THEN** the request lists only "Deploy a service with a Helm chart" as an open milestone
