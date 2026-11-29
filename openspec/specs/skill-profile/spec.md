# skill-profile Specification

## Purpose

Keeps the learner's skill profile: each skill's current and target level, learning status, intended outcome, evidence and source, presented on the Skills page as in the design kit.

## Requirements

### Requirement: Skill records
Each skill SHALL have a name, optional aliases, a current level and a target level (Unassessed, New, Exploring, Practising, Independent, Advanced), a status (Needs review, Learning, Established, Deferred), an optional outcome, evidence (experience entries and a note) and its sources (CV import, project brief requirement, manual). Skill names SHALL be unique per learner, compared without case, spacing or accents.

#### Scenario: Duplicate name
- **WHEN** a learner adds "kotlin multiplatform" while "Kotlin Multiplatform" exists
- **THEN** llmon refuses the duplicate and offers to open the existing skill

### Requirement: Skills page
The Skills page SHALL list the learner's skills with name, source, current level, target level and status, filterable by All skills, Learning, Needs review, Established and, when present, Deferred. When suggestions need review, the page SHALL show how many and lead to the first one.

#### Scenario: Filter to review
- **WHEN** a learner selects the Needs review filter
- **THEN** only skills with status Needs review are listed, each with a Review action

#### Scenario: Review line
- **WHEN** three skills need review
- **THEN** the page states "3 skills need your review" and its action opens the first of them

### Requirement: Edit and remove skills
A learner SHALL be able to add a skill by hand, edit any field of a skill, and remove a skill. Removing a skill SHALL NOT remove the experience entries it cited.

#### Scenario: Confirm a level by hand
- **WHEN** a learner sets a Needs review skill to level Independent with status Established and saves
- **THEN** the skill is listed as Established and no longer counts as needing review

### Requirement: Dashboard summary

The Dashboard SHALL show the number of skills that need review with an action to the next one, the learner's project briefs with their review progress, and an action to add a project brief. It SHALL also show the time planned this week, the next open session ("Up next") with a link to it, and this week's sessions with their state (Complete, Today, Scheduled) and a link to the full plan. The empty state SHALL remain until the learner has a skill, an experience entry or a brief.

#### Scenario: Briefs on the Dashboard

- **WHEN** a learner has a brief with five requirements of which two are decided
- **THEN** the Dashboard lists the brief with "2 of 5 reviewed" and a link to its review

#### Scenario: Next session on the Dashboard

- **WHEN** a learner has an open session today at 18:00 and another on Saturday
- **THEN** the Dashboard shows today's session under "Up next" as "Today · 18:00" with its goal and duration, and lists both under this week's learning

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
