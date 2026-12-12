# Spec Delta

## MODIFIED Requirements

### Requirement: Skill details run in the background

Suggesting skill details SHALL run as a cancellable background model task with a per-account hourly limit. The model gets only the skill's name, aliases, current level, target level and the outline (labels and headings) of the documentation in the dialog as marked data. Without a model, the action SHALL be unavailable with an explanation and every other part of the dialog SHALL keep working.

#### Scenario: Unreadable answer

- **WHEN** the model's answer does not fit the expected structure
- **THEN** the dialog says the suggestion could not be read and keeps the learner's values

#### Scenario: Milestones follow the documentation

- **WHEN** the dialog holds an unsaved entry "KMP guide" with the headings "Project setup", "expect/actual" and "Sharing a view model", and the learner asks for details
- **THEN** the model gets the label and these headings for this suggestion, and nothing is stored
