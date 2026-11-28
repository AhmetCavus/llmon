## ADDED Requirements

### Requirement: Actionable planned sessions

Every session a plan proposes SHALL have 3 to 5 concrete steps, each with minutes that add up to the session's duration, a deliverable stating what the learner has at the end, and a "done when" check the learner can verify themselves. Sessions added to the week SHALL keep these. Sessions added by hand MAY have none.

#### Scenario: Steps fill the session

- **WHEN** a plan proposes a 90-minute session
- **THEN** it lists 3 to 5 steps whose minutes add up to 90, a deliverable and a done-when check

#### Scenario: Kept after adding to the week

- **WHEN** the learner adds a previewed plan to the week and opens one of its sessions
- **THEN** the session dialog shows the same steps, deliverable and done-when check

#### Scenario: Manual session

- **WHEN** the learner adds a session by hand
- **THEN** it is saved without steps and the dialog shows no empty step list

### Requirement: Resources tied to sessions

A planned session SHALL name which of the plan's suggested resources it uses, if any. Only suggestions shown in the same preview SHALL be referenced. When the learner keeps a referenced suggestion, the saved session SHALL link to the saved resource. When the learner drops it, the reference SHALL be dropped too.

#### Scenario: Resource used in a session

- **WHEN** session 2 uses the suggested "CameraX overview" and the learner keeps it
- **THEN** session 2's dialog lists "CameraX overview" with its link

#### Scenario: Dropped resource

- **WHEN** the learner unticks a suggestion a session referenced, then adds the plan to the week
- **THEN** the saved session has no reference to it

### Requirement: Plans use the learner's context

A plan request SHALL give the model the meaning of each skill level, and also:
- the learner's experience entries related to the goal;
- the brief review's verdict and note for the requirements behind the goal;
- the learner's Established skills;
- the sessions already completed for this goal.

It SHALL include nothing of another learner.

#### Scenario: Continue instead of restarting

- **WHEN** the learner completed two sessions for a goal last week and builds a new plan for it
- **THEN** the model is told those sessions' titles and outcomes and asked to continue from them

#### Scenario: Existing experience is used

- **WHEN** the goal's brief review cites an Android CameraX experience entry
- **THEN** that entry is part of the request, so the plan need not teach Android camera basics

### Requirement: Learner answers in the plan builder

The plan builder SHALL offer three optional fields:
- what the learner wants to achieve by the end of the week, up to 200 characters;
- a preferred way to learn: hands-on, reading, video or mixed;
- setup notes, up to 200 characters.

Answers SHALL be sent only with that plan request and SHALL NOT be stored on the server. The browser SHALL remember the preferred way and the setup notes for the next plan.

#### Scenario: Week aim shapes the plan

- **WHEN** the learner writes "have a camera preview running on Android" and builds a plan
- **THEN** the request carries that aim and the last session's deliverable is checked against it by the model's instructions

#### Scenario: Remembered preference

- **WHEN** the learner chose "hands-on" for one plan and opens the builder again
- **THEN** "hands-on" is preselected and the week aim is empty

### Requirement: Quality checks on proposed sessions

llmon SHALL check every model-proposed session:
- the title does not start with a vague verb such as explore, understand, learn about or get familiar (or a German equivalent);
- the outcome is at most 25 words;
- the session has 3 to 5 steps and a deliverable.

Text SHALL never be shown cut off mid-sentence. Step minutes that do not add up SHALL be rescaled by code instead of failing the check.

#### Scenario: Outcome never cut mid-sentence

- **WHEN** the model writes an outcome longer than 25 words
- **THEN** the session fails the check instead of being shown cut off with "…"

#### Scenario: Step minutes rescaled

- **WHEN** the model gives a 90-minute session steps of 20, 30 and 20 minutes
- **THEN** the steps are rescaled to add up to 90 minutes and the session passes

### Requirement: One revision for failing sessions

When any proposed session fails the quality checks, llmon SHALL ask the model once to revise the plan, naming each failing session's problems. Each session SHALL use the first version that passes: revised, then original. A session that fails in both SHALL use the template wording for its slot. A plan whose first answer passes SHALL NOT be revised.

#### Scenario: Vague title revised

- **WHEN** the first answer titles a session "Explore Kotlin Multiplatform architecture"
- **THEN** llmon asks for one revision and shows the revised session if it passes

#### Scenario: Revision still fails

- **WHEN** the revised answer for a session still has no deliverable
- **THEN** that session uses the template wording while the passing sessions keep the model's wording

#### Scenario: Good first answer

- **WHEN** every session of the first answer passes the checks
- **THEN** llmon makes no second model call

### Requirement: Template plans are actionable

A template plan, used without a model or for an unusable answer, SHALL give each session steps, a deliverable and a done-when check in the learner's language, derived from the goal's name and intended outcome.

#### Scenario: No model configured

- **WHEN** the learner builds a plan without a model
- **THEN** each template session lists steps, a deliverable and a done-when check

### Requirement: Plan quality evaluation

The project SHALL provide a script that runs a fixed set of at least eight sample goals, without personal data, against the configured model. It SHALL apply the quality gate's checks and print, per goal, whether the model's wording was used, whether a revision was needed, the failures found and the time taken.

#### Scenario: Comparing two models

- **WHEN** the operator runs the script once per model setting
- **THEN** each run prints a summary with the share of sessions passing on the first answer and after revision
