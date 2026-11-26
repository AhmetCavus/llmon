# llmon specification

Status — Draft design specification, 26 November 2026.

llmon is an open-source learning planner on the Yappio foundation. The product includes a landing page and the Dashboard, Skills, Education Plan and Progress workspace views. The current prototype demonstrates offline examples. The project GitHub URL is awaiting confirmation.

The capability documents below are also supplied separately under `openspec/specs/`.


## Skill review

### Purpose

Compare a project requirement with the learner’s experience. Project requirements, profile evidence and learner decisions.

### Requirements

#### Requirement: Skill review

llmon SHALL show the source requirement and available profile evidence together. The learner can confirm prior experience, choose a learning goal or skip a suggestion.

##### Scenario: A skill is missing from the CV

- **GIVEN** A project asks for KMP camera integration and the CV mentions native camera work.
- **WHEN** The learner opens the suggested skill gap.
- **THEN** The review displays both pieces of evidence and leaves the decision to the learner.

##### Scenario: The learner has already used the skill

- **GIVEN** The learner can describe relevant prior work.
- **WHEN** They add that evidence and confirm their current level.
- **THEN** The Skills page reflects the update and the suggestion no longer needs review.


## Education planning

### Purpose

Build a prioritised plan within the learner’s time budget. Skill targets, resources, credential recommendations and learning sessions.

### Requirements

#### Requirement: Education planning

llmon SHALL propose sessions with a goal, priority, duration and intended outcome. Resource and certificate recommendations shall identify the provider and explain how the recommendation supports the goal.

##### Scenario: Turn a skill goal into practice

- **GIVEN** The learner selects a target skill and states their available time.
- **WHEN** They generate a plan.
- **THEN** The plan places prioritised sessions within that time and states what the learner can demonstrate.

##### Scenario: Evaluate a credential

- **GIVEN** A project names a professional certificate.
- **WHEN** A credential is suggested in the plan.
- **THEN** The recommendation identifies the issuer, links to the source and explains its relevance to the requirement.


## Learning progress

### Purpose

Track finished sessions and the evidence they produce. Completed minutes, time by skill, session history and evidence notes.

### Requirements

#### Requirement: Learning progress

llmon SHALL calculate completed learning time from finished sessions in the chosen period. A learner can attach evidence to the session where it was produced.

##### Scenario: Review the week

- **GIVEN** A 45-minute session has been completed.
- **WHEN** The learner opens the week containing that session.
- **THEN** The session contributes 45 minutes to the total and appears in the session history.

##### Scenario: Record an outcome

- **GIVEN** The learner has finished a working demo.
- **WHEN** They add a repository link or a note to the completed session.
- **THEN** The session retains its evidence for later review.


## assma and ellma

### Purpose

Bring in project context and share accepted learning sessions. Optional imports from assma and an explicit export to ellma.

### Requirements

#### Requirement: assma and ellma

llmon SHALL support an independent profile and learning plan. When a connection is used, the learner shall see the items they are importing or exporting.

##### Scenario: Bring a project from assma

- **GIVEN** A project has been selected in assma.
- **WHEN** The learner imports its requirements into llmon.
- **THEN** The review associates each requirement with its originating project.

##### Scenario: Send the plan to ellma

- **GIVEN** The learner has reviewed the dates and times of the sessions.
- **WHEN** They confirm the export.
- **THEN** The chosen sessions retain their titles, dates and durations in the handoff.


## Project source and platform

### Purpose

Provide the llmon application as open source on the Yappio foundation, with source access visible to visitors and learners.

### Requirements

#### Requirement: Project source access

llmon SHALL expose the configured public project GitHub link in the landing header, landing footer and workspace footer. The link SHALL be labelled GitHub, open the project repository in a new tab and provide an accessible name. Until the repository URL is confirmed, the preview SHALL explain that the link is forthcoming.

##### Scenario: Open the project source

- **GIVEN** A public llmon repository URL is configured.
- **WHEN** A visitor or learner activates GitHub.
- **THEN** The repository opens in a new tab without changing the current workspace.

##### Scenario: Await the repository URL

- **GIVEN** No public repository URL is configured.
- **WHEN** A visitor or learner activates GitHub.
- **THEN** The preview explains that the project repository link is forthcoming.

#### Requirement: Open-source application

llmon SHALL publish its application source, its selected open-source licence and contributor setup instructions. The selected licence SHALL be recorded before publication. Setup SHALL describe dependency access and configuration.

##### Scenario: Prepare a local installation

- **GIVEN** A contributor opens the public project repository.
- **WHEN** They follow the setup instructions.
- **THEN** The instructions identify all required packages and any access prerequisites.

#### Requirement: Yappio foundation

llmon SHALL use Yappio's application foundation for accounts, sessions and domain storage, following the ellma and assma integration pattern.

##### Scenario: Start a development instance

- **GIVEN** Yappio packages and the documented configuration are available.
- **WHEN** A contributor starts llmon.
- **THEN** llmon uses Yappio for its platform services and keeps its learning domain records scoped to the learner's account.
