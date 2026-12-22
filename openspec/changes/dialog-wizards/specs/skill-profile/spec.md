# Spec Delta

## MODIFIED Requirements

### Requirement: Strategic goal of a skill

A skill MAY have one strategic goal that its weekly plans work toward. It has:
- a kind: certification, project or portfolio piece, job or brief requirement, or reaching the target level;
- for a certification, an ordered list of up to 5 certification names of up to 120 characters each, which may be empty and names each certification once;
- an optional description of up to 300 characters;
- an optional target date.

The skill dialog SHALL let the learner set, change and remove it, and add, change and remove its certifications. A certification stored before a goal could have several SHALL be kept as the only entry of the list.

#### Scenario: Certification with a date

- **WHEN** the learner sets the strategic goal of "HL7 FHIR R4" to certification "HL7 FHIR R4 Proficiency" with target date 2027-03-31
- **THEN** the skill keeps that strategic goal and the Skills page shows it next to the skill

#### Scenario: Several certifications

- **WHEN** the learner adds "AWS Certified Developer – Associate" and "AWS Certified DevOps Engineer – Professional" to the goal of "AWS" and saves
- **THEN** the skill keeps both, in that order

#### Scenario: Same certification twice

- **WHEN** the learner enters "CKA" and "cka" and saves
- **THEN** the skill keeps "CKA" once

#### Scenario: Certification without a name

- **WHEN** the learner chooses the certification kind and leaves the name empty
- **THEN** the skill is saved with a certification goal without a name

#### Scenario: Certification stored earlier

- **WHEN** a skill was stored with the single certification "HL7 FHIR R4 Proficiency" before this change
- **THEN** the skill dialog shows it as the first certification, and saving keeps it

### Requirement: Suggest skill details

The skill dialog SHALL offer "Suggest details" for a named skill when a model is available. The model suggests an outcome, aliases, up to 8 milestones for the target level and, where it fits, a certification goal. Each part SHALL be shown next to the current value and applied only when the learner accepts it, and saved only when the learner saves the skill. An accepted certification SHALL be added to the certifications already in the dialog; when the list is full, it SHALL NOT be offered.

#### Scenario: Accept milestones only

- **WHEN** the learner asks for details on "Terraform" and accepts the suggested milestones but not the outcome
- **THEN** the dialog shows the milestones and keeps the learner's outcome, and nothing is stored until Save

#### Scenario: Suggested certification

- **WHEN** the suggestion includes the certification "HashiCorp Terraform Associate" and the skill has no strategic goal
- **THEN** the dialog offers it as a certification goal, marked "Suggested by llmon – please check"

#### Scenario: Suggestion beside an existing certification

- **WHEN** the dialog holds "CKA" and the learner accepts the suggested "CKAD"
- **THEN** the dialog holds "CKA" and "CKAD"
