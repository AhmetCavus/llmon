## ADDED Requirements

### Requirement: Strategic goal of a skill

A skill MAY have one strategic goal that its weekly plans work toward. It has:
- a kind: certification, project or portfolio piece, job or brief requirement, or reaching the target level;
- for a certification, an optional name of up to 120 characters;
- an optional description of up to 300 characters;
- an optional target date.

The skill dialog SHALL let the learner set, change and remove it.

#### Scenario: Certification with a date

- **WHEN** the learner sets the strategic goal of "HL7 FHIR R4" to certification "HL7 FHIR R4 Proficiency" with target date 2027-03-31
- **THEN** the skill keeps that strategic goal and the Skills page shows it next to the skill

#### Scenario: Certification without a name

- **WHEN** the learner chooses the certification kind and leaves the name empty
- **THEN** the skill is saved with a certification goal without a name

### Requirement: Strategic goal survives other changes

Skills without a strategic goal SHALL keep working as before. Changing a skill's other fields, its status or its sources SHALL keep its strategic goal.

#### Scenario: Status change keeps the goal

- **WHEN** the learner sets several skills to Deferred on the Skills page
- **THEN** their strategic goals are unchanged
