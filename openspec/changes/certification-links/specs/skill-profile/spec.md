# Spec Delta

## MODIFIED Requirements

### Requirement: Strategic goal of a skill

A skill MAY have one strategic goal that its weekly plans work toward. It has:
- a kind: certification, project or portfolio piece, job or brief requirement, or reaching the target level;
- for a certification, an ordered list of up to 5 certifications, which may be empty and names each certification once; each has a name of up to 120 characters and an optional https link of up to 500 characters;
- an optional description of up to 300 characters;
- an optional target date.

The skill dialog SHALL let the learner set, change and remove it, and add, change and remove its certifications and their links. It SHALL offer to open a valid link in a new tab. llmon SHALL NOT fetch these links or send them to the model. A link without a certification name, or one that is not a valid https address, SHALL NOT be saved, and the dialog SHALL say so at the field. Certifications stored before they could have a link, or before a goal could have several, SHALL be kept in their order without a link.

#### Scenario: Certification with a date

- **WHEN** the learner sets the strategic goal of "HL7 FHIR R4" to certification "HL7 FHIR R4 Proficiency" with target date 2027-03-31
- **THEN** the skill keeps that strategic goal and the Skills page shows it next to the skill

#### Scenario: Several certifications

- **WHEN** the learner adds "AWS Certified Developer – Associate" and "AWS Certified DevOps Engineer – Professional" to the goal of "AWS" and saves
- **THEN** the skill keeps both, in that order

#### Scenario: Certification with a link

- **WHEN** the learner adds "CKA" with the link "https://www.cncf.io/training/certification/cka/" and saves
- **THEN** the skill keeps the link with "CKA", and the dialog offers to open it

#### Scenario: Invalid link

- **WHEN** the learner enters "http://example.com" as a certification's link and saves from another step
- **THEN** the dialog opens Goal, says at the field that the link must start with https://, and stores nothing

#### Scenario: Link without a name

- **WHEN** the learner enters a link but no name for a certification and saves
- **THEN** the dialog points at the missing name and stores nothing

#### Scenario: Same certification twice

- **WHEN** the learner enters "CKA" and "cka" and saves
- **THEN** the skill keeps "CKA" once

#### Scenario: Certification without a name

- **WHEN** the learner chooses the certification kind and leaves name and link empty
- **THEN** the skill is saved with a certification goal without a name

#### Scenario: Certification stored earlier

- **WHEN** a skill was stored with the certifications "CKA" and "CKS" before they could have links
- **THEN** the skill dialog shows both in that order with empty links, and saving keeps them

### Requirement: Suggest skill details

The skill dialog SHALL offer "Suggest details" for a named skill when a model is available. The model suggests an outcome, aliases, up to 8 milestones for the target level and, where it fits, a certification goal. Each part SHALL be shown next to the current value and applied only when the learner accepts it, and saved only when the learner saves the skill. An accepted certification SHALL be added without a link to the certifications already in the dialog, whose links stay; when the list is full, it SHALL NOT be offered.

#### Scenario: Accept milestones only

- **WHEN** the learner asks for details on "Terraform" and accepts the suggested milestones but not the outcome
- **THEN** the dialog shows the milestones and keeps the learner's outcome, and nothing is stored until Save

#### Scenario: Suggested certification

- **WHEN** the suggestion includes the certification "HashiCorp Terraform Associate" and the skill has no strategic goal
- **THEN** the dialog offers it as a certification goal, marked "Suggested by llmon – please check"

#### Scenario: Suggestion beside an existing certification

- **WHEN** the dialog holds "CKA" with a link and the learner accepts the suggested "CKAD"
- **THEN** the dialog holds "CKA" with its link and "CKAD" without one
