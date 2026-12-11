## ADDED Requirements

### Requirement: Changing a preview by hand

Before adding a preview to the week, the learner SHALL be able to edit each proposed session's title, outcome, priority, steps, deliverable and done-when check, and to remove a session from the preview. "Add to week" SHALL save exactly the sessions left, as they are shown, and SHALL NOT be possible with none left. A session's day, start and duration are not changed in the preview. Closing the builder SHALL discard the edits with the preview.

#### Scenario: Remove a proposed session

- **WHEN** the learner removes session 2 of a three-session preview and chooses "Add to week"
- **THEN** sessions 1 and 3 are added to the week and session 2 is not

#### Scenario: Reword a proposed session

- **WHEN** the learner changes a proposed session's title to "Camera demo on Android" and its first step, then adds the preview
- **THEN** the session in the week has that title and that first step, with step minutes that add up to its duration

#### Scenario: Nothing left

- **WHEN** the learner removes every proposed session
- **THEN** "Add to week" is not possible and the preview says that no session is left

#### Scenario: Invalid edit

- **WHEN** the learner clears a proposed session's title
- **THEN** the field shows that a title is required and "Add to week" is not possible until it is fixed

### Requirement: Rules for hand-edited sessions

A session the learner words by hand, in the preview or in the session dialog, SHALL keep the plan's limits for its title, outcome, steps (none, or 3 to 5), deliverable and done-when check. Hand edits SHALL NOT be sent to the model, except as the preview's wording in a revision the learner asks for, and SHALL NOT be held to the model's quality checks, such as vague titles or outcome length.

#### Scenario: A short title is accepted

- **WHEN** the learner renames a proposed session to "Practise"
- **THEN** llmon accepts it, although the model's checks would flag it as vague

#### Scenario: Limits apply

The limits are: a title of 1 to 120 characters, an outcome of at most 300, steps of at most 140 characters each, a deliverable of at most 160 and a done-when check of at most 200 characters.

- **WHEN** the learner enters a step longer than 140 characters
- **THEN** the field says the text is too long and the session cannot be saved until it is fixed

## MODIFIED Requirements

### Requirement: Session dialog

The learner SHALL be able to open a session to change its day within the current week, start time, duration (5 to 480 minutes) and priority, mark it complete or open again, or delete it. For a session in the current week, the learner SHALL also be able to change its title, outcome, steps (add, remove, reorder, change their text and minutes), deliverable and done-when check, whether the session was planned or added by hand, within the limits of a planned session. The learner SHALL also be able to add a session for a Learning skill by hand. A changed session SHALL keep the no-overlap rule and explain a conflict. A changed session SHALL keep its source (planned by the model, from the template or added by hand). For a completed session, the dialog SHALL also show its evidence note and link and let the learner change them. The week's list SHALL offer each session's dialog through an icon button named "Edit" that never overlaps the session's day and time, in any language or width.

#### Scenario: Complete a session

- **WHEN** the learner marks a session complete and saves
- **THEN** it shows as Done on the plan and no longer counts as remaining

#### Scenario: Overlapping change

- **WHEN** the learner moves a session onto a time taken by another session
- **THEN** llmon refuses the change and names the conflicting session

#### Scenario: Evidence in the dialog

- **WHEN** the learner opens a completed session that has the evidence note "Demo runs on Android"
- **THEN** the dialog shows the note and can change it, and the same evidence shows in Progress

#### Scenario: Reword a planned session

- **WHEN** the learner changes a planned session's title and removes one of its four steps, then saves
- **THEN** the session shows the new title and three steps whose minutes add up to its duration, and it is still a planned session

#### Scenario: Steps for a manual session

- **WHEN** the learner adds three steps to a session they added by hand and saves
- **THEN** the dialog shows those steps the next time it opens

#### Scenario: The edit button keeps clear of the time

- **WHEN** the learner views the week in German at phone width
- **THEN** each open session shows its day, start and duration in full, next to an icon button named "Bearbeiten"

#### Scenario: Too few steps

- **WHEN** the learner leaves a session with one or two steps
- **THEN** llmon refuses the change and says that a session has no steps or 3 to 5

### Requirement: Actionable planned sessions

Every session a plan proposes SHALL have 3 to 5 concrete steps, each with minutes that add up to the session's duration, a deliverable stating what the learner has at the end, and a "done when" check the learner can verify themselves. Sessions added to the week SHALL keep these unless the learner changes them. Sessions added by hand MAY have none. Whenever steps are saved, after a hand edit or a change of duration, their minutes SHALL add up to the session's duration: llmon SHALL rescale them in proportion, in multiples of 5 minutes and at least 5 minutes each.

#### Scenario: Steps fill the session

- **WHEN** a plan proposes a 90-minute session
- **THEN** it lists 3 to 5 steps whose minutes add up to 90, a deliverable and a done-when check

#### Scenario: Kept after adding to the week

- **WHEN** the learner adds a previewed plan to the week and opens one of its sessions
- **THEN** the session dialog shows the same steps, deliverable and done-when check, including any changes the learner made in the preview

#### Scenario: Manual session

- **WHEN** the learner adds a session by hand
- **THEN** it is saved without steps and the dialog shows no empty step list

#### Scenario: Edited minutes are fitted

- **WHEN** the learner gives a 60-minute session steps of 30, 30 and 30 minutes and saves
- **THEN** the saved steps add up to 60 minutes, in the same proportions

### Requirement: Revising a preview with feedback

The learner SHALL be able to ask for a revised preview by saying, in up to 500 characters, what does not fit. The model SHALL receive the current preview's wording as shown, including the learner's hand edits, the feedback and the same learner context as for a new plan. The revised preview SHALL keep the budget, the session count, the durations and the placement rules, and SHALL pass the same quality checks. When the learner has removed sessions from the preview, llmon SHALL say before revising that the revision brings them back, and SHALL revise only after the learner agrees.

#### Scenario: Feedback applied

- **WHEN** the learner says "I have no Mac, drop iOS" about a preview whose session 2 builds the iOS camera
- **THEN** a new preview replaces the old one, with session 2 reworded without iOS and the same durations

#### Scenario: Revision fails

- **WHEN** the model is unavailable or the revision fails
- **THEN** the previous preview stays as it was, including the learner's hand changes, and the learner sees why

#### Scenario: Revision after a removal

- **WHEN** the learner has removed one of three proposed sessions and asks for a revision
- **THEN** llmon asks first, and only after the learner agrees does a revised preview with three sessions replace the current one
