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

The learner SHALL be able to open a session to change its day within the current week, start time, duration (5 to 480 minutes) and priority, mark it complete or open again, or delete it. The learner SHALL also be able to add a session for a Learning skill by hand. A changed session SHALL keep the no-overlap rule and explain a conflict. For a completed session, the dialog SHALL also show its evidence note and link and let the learner change them.

#### Scenario: Complete a session

- **WHEN** the learner marks a session complete and saves
- **THEN** it shows as Done on the plan and no longer counts as remaining

#### Scenario: Overlapping change

- **WHEN** the learner moves a session onto a time taken by another session
- **THEN** llmon refuses the change and names the conflicting session

#### Scenario: Evidence in the dialog

- **WHEN** the learner opens a completed session that has the evidence note "Demo runs on Android"
- **THEN** the dialog shows the note and can change it, and the same evidence shows in Progress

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

Deleting a skill SHALL delete its sessions and resources. A skill that is no longer Learning SHALL keep its sessions but SHALL no longer be offered when building a plan. Before deleting a skill, one or several, the confirmation SHALL say that its sessions go too, including their logged learning time and evidence.

#### Scenario: Skill deleted

- **WHEN** the learner deletes a skill that has two sessions and one resource
- **THEN** the sessions and the resource are gone from the plan

#### Scenario: Deletion warns about logged learning

- **WHEN** the learner asks to delete a skill
- **THEN** the confirmation says that its sessions, logged learning time and evidence are deleted with it

#### Scenario: Goal reached

- **WHEN** a skill with completed sessions is set to Established
- **THEN** its sessions, learning time and evidence stay in Progress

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

### Requirement: Plans serve the strategic goal

When the learning goal has a strategic goal, the plan request SHALL include it. With a target date, it SHALL also give the number of weeks left, counted from the learner's today, or say that the date has passed. The preview SHALL show the strategic goal with its target date.

#### Scenario: Pacing toward a certification

- **WHEN** the learner builds a plan for a goal whose strategic goal is a certification due in 10 weeks
- **THEN** the request names the certification and says that 10 weeks are left

#### Scenario: Target date passed

- **WHEN** the target date is before the learner's today
- **THEN** the request says the target date has passed instead of giving a negative number of weeks

#### Scenario: No strategic goal

- **WHEN** the goal has no strategic goal
- **THEN** the plan is built as before

### Requirement: Week goal

Each plan SHALL state the week's goal in one sentence, which the preview shows. The week goal is:
- the learner's own week aim, when they gave one;
- otherwise one the model derives from the strategic goal or, without one, from the intended outcome;
- in a template plan, wording built from the goal.

The last session's deliverable SHALL serve the week goal.

#### Scenario: Week derived from the strategic goal

- **WHEN** the learner builds a plan without a week aim for a goal with a strategic goal
- **THEN** the preview shows the week goal the model derived

#### Scenario: Learner's aim wins

- **WHEN** the learner writes a week aim and builds a plan
- **THEN** the preview's week goal is that aim

### Requirement: Suggested certification

When the strategic goal is a certification without a name, the model SHALL suggest one fitting certification. The preview SHALL show it as unverified and offer to adopt it as the goal's certification. Nothing SHALL be stored before the learner adopts it. When a name is given, no other certification SHALL be suggested.

#### Scenario: Suggestion adopted

- **WHEN** the model suggests "AWS Certified Solutions Architect – Associate" and the learner adopts it
- **THEN** the skill's strategic goal names that certification, and the next plan works toward it

#### Scenario: Suggestion ignored

- **WHEN** the learner adds the plan to the week without adopting the suggestion
- **THEN** the strategic goal still has no certification name

### Requirement: Revising a preview with feedback

The learner SHALL be able to ask for a revised preview by saying, in up to 500 characters, what does not fit. The model SHALL receive the current preview's wording, the feedback and the same learner context as for a new plan. The revised preview SHALL keep the budget, the session count, the durations and the placement rules, and SHALL pass the same quality checks.

#### Scenario: Feedback applied

- **WHEN** the learner says "I have no Mac, drop iOS" about a preview whose session 2 builds the iOS camera
- **THEN** a new preview replaces the old one, with session 2 reworded without iOS and the same durations

#### Scenario: Revision fails

- **WHEN** the model is unavailable or the revision fails
- **THEN** the previous preview stays as it was and the learner sees why

### Requirement: Feedback is not stored

Plan feedback SHALL be sent to the model only and SHALL never be stored. Each revision SHALL count against the plan rate limit. Nothing of a revised preview SHALL be saved before "Add to week".

#### Scenario: Nothing kept

- **WHEN** the learner revises a preview twice and closes the builder
- **THEN** no feedback, preview or session is stored

### Requirement: The assistant asks whether a plan fits

When a preview is ready in the plan builder, the assistant SHALL open expanded inside the builder and ask, in llmon's own wording and without a model call, whether the plan fits. While a preview is shown, the assistant SHALL see the preview and the strategic goal. It SHALL offer to revise the preview.

#### Scenario: Opens after the preview

- **WHEN** a preview appears in the plan builder
- **THEN** the assistant opens inside the builder with a question such as "Does this plan fit? Tell me what to change." and its field is ready to type in

#### Scenario: Plan accepted in conversation

- **WHEN** the learner answers "looks good"
- **THEN** the assistant does not revise the plan and points to "Add to week"

### Requirement: Revising through the assistant

When the learner tells the assistant what to change, it SHALL propose a revision with a summary of the feedback, and the builder SHALL start that revision. The assistant SHALL NOT add the plan to the week. When the builder closes, the assistant SHALL again offer the services of the page behind it.

#### Scenario: Feedback through the assistant

- **WHEN** the learner answers "too much reading, I want to build something"
- **THEN** the assistant says it is revising the plan, and the builder shows the revision's progress and then the new preview

#### Scenario: Back to the page

- **WHEN** the learner closes the plan builder
- **THEN** the assistant again offers the Education Plan page's services
