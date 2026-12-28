# Spec Delta

## MODIFIED Requirements

### Requirement: Plans serve the strategic goal

When the learning goal has a strategic goal, the plan request SHALL include it, with the name of every certification in the learner's order and without their links. With a target date, it SHALL also give the number of weeks left, counted from the learner's today, or say that the date has passed. The preview SHALL show the strategic goal with its certifications and target date; a certification with a link SHALL open it in a new tab.

#### Scenario: Pacing toward a certification

- **WHEN** the learner builds a plan for a goal whose strategic goal is a certification due in 10 weeks
- **THEN** the request names the certification and says that 10 weeks are left

#### Scenario: Several certifications

- **WHEN** the learner builds a plan for a goal that names "CKA" and then "CKS"
- **THEN** the request and the preview name both, "CKA" first

#### Scenario: Certification with a link

- **WHEN** the learner builds a plan for a goal whose certification "CKA" has a link
- **THEN** the preview shows "CKA" as a link to that address, and the request to the model holds the name but not the address

#### Scenario: Target date passed

- **WHEN** the target date is before the learner's today
- **THEN** the request says the target date has passed instead of giving a negative number of weeks

#### Scenario: No strategic goal

- **WHEN** the goal has no strategic goal
- **THEN** the plan is built as before
