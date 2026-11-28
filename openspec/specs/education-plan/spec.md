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

#### Scenario: Plan only for learning goals

- **WHEN** the learner has no skill with status Learning
- **THEN** the Education Plan view shows an empty state that leads to the Skills page instead of offering to build a plan

### Requirement: Build a plan for a learning goal

llmon SHALL let the learner choose one Learning skill and the minutes it gets this week (30 to 600), and preview proposed sessions before saving. Each proposed session SHALL have a title, what it demonstrates, the goal it belongs to, a priority and a duration. The durations SHALL add up to the chosen minutes, and no session SHALL be shorter than 15 or longer than 120 minutes.

#### Scenario: Budget becomes sessions

- **WHEN** the learner builds a plan for Kotlin Multiplatform with 180 minutes
- **THEN** the preview lists sessions whose durations add up to 180 minutes, each naming what it demonstrates

#### Scenario: Nothing is saved before confirmation

- **WHEN** the learner closes the preview without choosing "Add to week"
- **THEN** no session or resource is saved

### Requirement: Model-proposed sessions with a template fallback

When a model is available, the session titles, outcomes and suggestions SHALL come from it, based on the goal's target level, intended outcome and the brief requirements behind the goal. llmon SHALL replace any answer that is unusable with a template plan for the same goal and budget. When no model is available, llmon SHALL offer the template plan and say why.

#### Scenario: No model configured

- **WHEN** the learner builds a plan while automatic reading is unavailable
- **THEN** the preview shows template sessions for the goal and notes that no model suggested them

#### Scenario: Unusable answer

- **WHEN** the model answers with no usable session titles
- **THEN** the preview uses the template sessions and keeps the chosen budget

### Requirement: Placement in the week

llmon SHALL place proposed sessions in free time of the current week (Monday to Sunday in the learner's local time), from now until Sunday, between 09:00 and 21:00, on a 30-minute grid. Placed sessions SHALL NOT overlap existing sessions, and SHALL spread across different days before sharing a day. If the sessions do not fit, llmon SHALL say the week is full and suggest a smaller budget.

#### Scenario: Busy evening

- **WHEN** Thursday 18:00–19:30 is already taken and a 45-minute session is placed on Thursday
- **THEN** it starts no earlier than 19:30 or before 18:00 without overlapping

#### Scenario: Week is full

- **WHEN** the remaining free time this week is shorter than the chosen budget
- **THEN** llmon adds nothing and suggests a smaller budget

### Requirement: Education Plan view

The Education Plan view SHALL offer Week, Priorities and Resources:

- **Week** SHALL show the current week's days with each session's start time and duration, the time scheduled this week, and the list of this week's sessions with the number still open.
- **Priorities** SHALL list open sessions by priority (High, Normal, Low), then time.
- **Resources** SHALL list accepted resources and certificates grouped by goal.

#### Scenario: Week overview

- **WHEN** the learner has sessions of 45, 90 and 45 minutes this week and one is complete
- **THEN** the week shows "3 h scheduled", each session on its day, and "2 remaining"

#### Scenario: Priorities

- **WHEN** an open High session is scheduled after an open Normal session
- **THEN** the High session is listed first

### Requirement: Session dialog

The learner SHALL be able to open a session to change its day within the current week, start time, duration (5 to 480 minutes) and priority, mark it complete or open again, or delete it. The learner SHALL also be able to add a session for a Learning skill by hand. A changed session SHALL keep the no-overlap rule and explain a conflict.

#### Scenario: Complete a session

- **WHEN** the learner marks a session complete and saves
- **THEN** it shows as Done on the plan and no longer counts as remaining

#### Scenario: Overlapping change

- **WHEN** the learner moves a session onto a time taken by another session
- **THEN** llmon refuses the change and names the conflicting session

### Requirement: Resource and certificate suggestions

A plan preview SHALL show the suggested resources and certificates, each with title, provider or issuer, an https link and why it supports the goal, marked as unverified. llmon SHALL drop a suggestion without a valid https link, provider or reason. It SHALL NOT fetch the links. Only suggestions the learner accepts SHALL be saved.

#### Scenario: Unverified suggestion

- **WHEN** the preview suggests "Use platform-specific APIs" from Kotlin documentation
- **THEN** it shows the provider, opens the link in a new tab, and labels it as not checked by llmon

#### Scenario: Certificate named by a brief

- **WHEN** the goal comes from a brief that names a professional certificate
- **THEN** a certificate suggestion names the issuer, links to its source and explains its relevance to that requirement

#### Scenario: Learner keeps a resource

- **WHEN** the learner accepts one of two suggested resources and adds the plan to the week
- **THEN** only the accepted resource appears under Resources

### Requirement: Goal changes reach the plan

Deleting a skill SHALL delete its sessions and resources. A skill that is no longer Learning SHALL keep its sessions but SHALL no longer be offered when building a plan.

#### Scenario: Skill deleted

- **WHEN** the learner deletes a skill that has two sessions and one resource
- **THEN** the sessions and the resource are gone from the plan
