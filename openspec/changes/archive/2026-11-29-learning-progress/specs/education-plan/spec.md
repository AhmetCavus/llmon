## MODIFIED Requirements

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
