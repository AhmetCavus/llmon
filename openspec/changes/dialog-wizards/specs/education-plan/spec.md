# Spec Delta

## MODIFIED Requirements

### Requirement: Plans serve the strategic goal

When the learning goal has a strategic goal, the plan request SHALL include it, with every certification it names in the learner's order. With a target date, it SHALL also give the number of weeks left, counted from the learner's today, or say that the date has passed. The preview SHALL show the strategic goal with its certifications and target date.

#### Scenario: Pacing toward a certification

- **WHEN** the learner builds a plan for a goal whose strategic goal is a certification due in 10 weeks
- **THEN** the request names the certification and says that 10 weeks are left

#### Scenario: Several certifications

- **WHEN** the learner builds a plan for a goal that names "CKA" and then "CKS"
- **THEN** the request and the preview name both, "CKA" first

#### Scenario: Target date passed

- **WHEN** the target date is before the learner's today
- **THEN** the request says the target date has passed instead of giving a negative number of weeks

#### Scenario: No strategic goal

- **WHEN** the goal has no strategic goal
- **THEN** the plan is built as before

### Requirement: Suggested certification

When the strategic goal is a certification goal that names none, the model SHALL suggest one fitting certification. The preview SHALL show it as unverified and offer to adopt it as the goal's certification. Nothing SHALL be stored before the learner adopts it. When the goal names at least one certification, no other SHALL be suggested.

#### Scenario: Suggestion adopted

- **WHEN** the model suggests "AWS Certified Solutions Architect – Associate" and the learner adopts it
- **THEN** the skill's strategic goal names that certification, and the next plan works toward it

#### Scenario: Suggestion ignored

- **WHEN** the learner adds the plan to the week without adopting the suggestion
- **THEN** the strategic goal still has no certification name
