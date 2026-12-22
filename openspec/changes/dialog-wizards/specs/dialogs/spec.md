# Spec Delta

## Purpose

How llmon's dialogs present their own actions, and how dialogs that add or edit a record divide their inputs into steps, so that no dialog is one long form with its actions out of sight.

## ADDED Requirements

### Requirement: Dialog actions at the top

A dialog's own actions, such as saving, deleting or starting a task, SHALL be in its header beside the close button and SHALL stay visible while the dialog's content scrolls. Each SHALL be an icon button whose name is available to assistive technology and as a tooltip. A dialog SHALL NOT repeat its close button as a cancel button. Focus, which fills the whole screen, keeps its own layout.

#### Scenario: Save while scrolled down

- **WHEN** the learner has scrolled to the end of a skill's documentation
- **THEN** the save and close buttons are still visible at the top of the dialog

#### Scenario: Name of an icon action

- **WHEN** a screen reader reaches the save button of the skill dialog, or the pointer rests on it
- **THEN** it is named "Save skill"

#### Scenario: Delete still asks

- **WHEN** the learner chooses the delete icon of a skill
- **THEN** llmon asks for confirmation and names what is removed, before anything is deleted

### Requirement: Errors beside the actions

When an action of a dialog fails, the dialog SHALL stay open with its values and SHALL show the reason at the top, visible without scrolling.

#### Scenario: Duplicate name

- **WHEN** the learner saves a skill whose name exists, from the last step
- **THEN** the reason and the link to the existing skill show under the header

### Requirement: Record dialogs in steps

The dialogs that add or edit a skill, role, knowledge item, experience entry, material or session SHALL show their inputs in named steps, one at a time, with the current step marked. The learner SHALL be able to go to the next and the previous step and to open any step directly, by pointer and by keyboard. Changing the step SHALL keep every value and any running suggestion. Nothing SHALL be stored by changing the step.

#### Scenario: Values survive a change of step

- **WHEN** the learner enters a name, opens Goal, adds a milestone and returns to Basics
- **THEN** the name is still there, and the milestone is there when they open Goal again

#### Scenario: Suggestions keep running

- **WHEN** the learner starts "Suggest details" and opens another step
- **THEN** the task goes on and its result is shown on the step it was started from

#### Scenario: Drafted requirements

- **WHEN** a role draft finishes while the learner is still on Suggestions
- **THEN** the dialog opens Requirements with the drafted rows

### Requirement: Save from any step

A record SHALL be savable from every step. When an input is missing or not valid, llmon SHALL open the step that holds it and say what is wrong there, and SHALL store nothing. In a new record, Enter in a one-line field SHALL go to the next step and save only on the last one; in an existing record, Enter SHALL save.

#### Scenario: Quick change

- **WHEN** the learner opens an existing skill, changes its level and saves on the first step
- **THEN** the skill is saved with all its other values unchanged

#### Scenario: Missing value on another step

- **WHEN** the learner leaves a milestone empty on Goal and saves from Evidence
- **THEN** the dialog opens Goal, marks the empty milestone and stores nothing

#### Scenario: Enter in a new record

- **WHEN** the learner types the name of a new skill and presses Enter
- **THEN** the next step opens and nothing is stored yet
