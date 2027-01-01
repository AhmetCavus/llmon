# Skill questions

## MODIFIED Requirements

### Requirement: Questions and answers

A learner SHALL be able to add, edit and delete questions of up to 500 characters, each with 1 to 20 answers of up to 300 characters, up to 5,000 questions. They SHALL mark each answer correct or false, and at least one SHALL be correct. A question MAY belong to one of the learner's skills. Questions SHALL be visible to their learner only. They SHALL be sent to the model only when the learner asks for suggestions, and never to the assistant's conversation. Deleting a skill SHALL keep its questions without that link.

#### Scenario: Several correct answers

- **WHEN** the learner adds a question with four answers and marks two of them correct
- **THEN** the question is stored with both marks

#### Scenario: No correct answer

- **WHEN** the learner saves a question whose answers are all false
- **THEN** it is not stored, and llmon says what is missing

#### Scenario: Empty rows

- **WHEN** the learner leaves an added answer empty and saves
- **THEN** the question is stored without that answer

#### Scenario: Foreign skill

- **WHEN** a request links a question to another learner's skill
- **THEN** nothing is stored

#### Scenario: Skill deleted

- **WHEN** the learner deletes a skill with three questions
- **THEN** the three questions stay in Materials without a skill

#### Scenario: Asking the assistant

- **WHEN** the learner writes to the assistant on the Materials page
- **THEN** no question is part of what the model gets
