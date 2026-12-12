## ADDED Requirements

### Requirement: Postpone sessions to next week

llmon SHALL let the learner postpone an open session of the current week to next week, and postpone all open sessions of the current week at once after a confirmation. A postponed session SHALL keep its weekday and start time when that time is free next week; otherwise llmon SHALL place it in free time of next week between 09:00 and 21:00, on the same weekday first. Everything else about it SHALL stay the same.

#### Scenario: Same time next week

- **WHEN** the learner postpones Thursday's 18:00 session and next Thursday 18:00 is free
- **THEN** it moves to next Thursday 18:00 with its steps unchanged, and llmon names that day and time

#### Scenario: Time taken next week

- **WHEN** next Thursday 18:00 is taken
- **THEN** the session moves to other free time next week without overlapping

#### Scenario: Postpone the rest of the week

- **WHEN** the week has one completed and three open sessions and the learner confirms postponing the open ones
- **THEN** the three move to next week and the completed one stays

### Requirement: Postponing moves all or none

When next week has no room for all of the chosen sessions, llmon SHALL move none and say so.

#### Scenario: No room

- **WHEN** next week cannot take all chosen sessions
- **THEN** every session stays where it is and llmon says next week is full

## MODIFIED Requirements

### Requirement: Education Plan view

The Education Plan view SHALL offer Week, Priorities and Resources:

- **Week** SHALL show the current week's days with each session's start time and duration, the time scheduled this week, and the list of this week's sessions with the number still open. Next week's sessions SHALL be listed below, outside this week's figures.
- **Priorities** SHALL list open sessions by priority (High, Normal, Low), then time.
- **Resources** SHALL list accepted resources and certificates grouped by goal.

#### Scenario: Week overview

- **WHEN** the learner has sessions of 45, 90 and 45 minutes this week and one is complete
- **THEN** the week shows "3 h scheduled", each session on its day, and "2 remaining"

#### Scenario: Priorities

- **WHEN** an open High session is scheduled after an open Normal session
- **THEN** the High session is listed first

#### Scenario: Next week's sessions

- **WHEN** the learner has postponed a session to next week
- **THEN** it is listed under next week with its day and time, and this week's scheduled time no longer includes it

### Requirement: Session dialog

The learner SHALL be able to open a session to change its day within the current week or, while it is open, next week, start time, duration (5 to 480 minutes) and priority, mark it complete or open again, or delete it. The learner SHALL also be able to add a session for a Learning skill by hand. A changed session SHALL keep the no-overlap rule and explain a conflict. For a completed session, the dialog SHALL also show its evidence note and link and let the learner change them.

#### Scenario: Complete a session

- **WHEN** the learner marks a session complete and saves
- **THEN** it shows as Done on the plan and no longer counts as remaining

#### Scenario: Overlapping change

- **WHEN** the learner moves a session onto a time taken by another session
- **THEN** llmon refuses the change and names the conflicting session

#### Scenario: Evidence in the dialog

- **WHEN** the learner opens a completed session that has the evidence note "Demo runs on Android"
- **THEN** the dialog shows the note and can change it, and the same evidence shows in Progress

#### Scenario: Bring a session back

- **WHEN** the learner opens a session of next week and chooses a free time this week
- **THEN** it is listed in this week again

#### Scenario: Not completable ahead of its week

- **WHEN** a session lies in next week
- **THEN** it cannot be marked complete

### Requirement: Rewording a session

For a session in the current or next week, the session dialog SHALL let the learner change its title, outcome, steps (add, remove, reorder, change their text and minutes), deliverable and done-when check, whether the session was planned or added by hand, within the limits of a planned session. A reworded session SHALL keep its source (planned by the model, from the template or added by hand).

#### Scenario: Reword a planned session

- **WHEN** the learner changes a planned session's title and removes one of its four steps, then saves
- **THEN** the session shows the new title and three steps whose minutes add up to its duration, and it is still a planned session

#### Scenario: Steps for a manual session

- **WHEN** the learner adds three steps to a session they added by hand and saves
- **THEN** the dialog shows those steps the next time it opens

#### Scenario: Too few steps

- **WHEN** the learner leaves a session with one or two steps
- **THEN** llmon refuses the change and says that a session has no steps or 3 to 5
