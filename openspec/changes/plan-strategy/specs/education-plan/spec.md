## ADDED Requirements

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
