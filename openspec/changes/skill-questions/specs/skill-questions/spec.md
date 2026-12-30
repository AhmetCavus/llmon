# Spec Delta

## Purpose

Questions with correct and false answers that a learner collects for a skill, and the quiz that asks and checks them at growing intervals.

## ADDED Requirements

### Requirement: Questions and answers

A learner SHALL be able to add, edit and delete questions of up to 500 characters, each with 1 to 20 answers of up to 300 characters, up to 5,000 questions. They SHALL mark each answer correct or false, and at least one SHALL be correct. A question MAY belong to one of the learner's skills. Questions SHALL be visible to their learner only and SHALL NOT be sent to a model or the assistant. Deleting a skill SHALL keep its questions without that link.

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

### Requirement: Q&A in Focus

Focus SHALL have a Q&A section with the questions of the session's skill and SHALL let the learner add, edit and delete them. A question added there SHALL belong to that skill. Enter SHALL go from the question to its answers and on to the next answer. Closing or finishing Focus SHALL store a complete question that was typed but not added and SHALL NOT drop an incomplete one without asking.

#### Scenario: Added while learning

- **WHEN** the learner adds a question in the focus of a Kubernetes session
- **THEN** it is in the section, in the Q&A step of the skill Kubernetes and in Materials

#### Scenario: Closed with an incomplete question

- **WHEN** the learner has typed a question without a correct answer and closes Focus
- **THEN** llmon asks before closing

### Requirement: Q&A in the skill dialog

The skill dialog SHALL have a Q&A step in which the learner adds, changes and removes the skill's questions; they SHALL be stored when the skill is saved. An unfinished question SHALL keep the dialog open on that step. A question that cannot be stored SHALL stay in the dialog with the reason.

#### Scenario: New skill with questions

- **WHEN** the learner adds a skill with two questions and saves
- **THEN** the skill is stored and both questions belong to it

#### Scenario: Unfinished question

- **WHEN** the learner saves the skill while a question has no correct answer
- **THEN** nothing is stored, and the dialog opens that question and says what is missing

### Requirement: Starting the quiz

The learner SHALL be able to start the quiz in Focus and in the skill dialog with the questions of the skill, and in Materials with the questions shown there. Before it starts they SHALL choose all questions or only those due.

#### Scenario: Questions of a skill

- **WHEN** the learner starts the quiz in the skill dialog of Kubernetes
- **THEN** it asks questions of Kubernetes only

### Requirement: Checked answers

For a question with a false answer the quiz SHALL show all answers in random order, SHALL say when several are correct, and SHALL let the learner pick and check by pointer and by keyboard. It SHALL count as known only when every correct answer and no false one was picked. Then the quiz SHALL mark the correct answers and the wrong picks, not by colour alone, and store the result. Which answers are correct SHALL NOT be on the page before the check.

#### Scenario: One correct answer missing

- **WHEN** two answers are correct and the learner picks only one of them
- **THEN** the question counts as missed and the other correct answer is marked

#### Scenario: Left after the check

- **WHEN** the learner checks an answer and closes the quiz on the result
- **THEN** the result is stored

### Requirement: Open questions

A question whose answers are all correct SHALL be asked without them. On request the quiz SHALL show the answers, and the learner SHALL say whether they knew it.

#### Scenario: Open question

- **WHEN** a question has one answer, marked correct
- **THEN** the quiz shows only the question until the learner reveals the answer, and then offers "Knew it" and "Again"

### Requirement: Repeating questions

Each question SHALL have its own date and follow the intervals of learning cards: due at once when new, after 1, 3, 7, 16 and 35 days when known on a day it is due, and the next day when missed. A missed question SHALL come back in the same round until it is known. Editing a question SHALL keep its date.

#### Scenario: Two questions of a skill

- **WHEN** the learner knows one of two new questions and misses the other
- **THEN** tomorrow both are due, and the known one is next due three days later if it is known again

### Requirement: Due questions on the Dashboard

When questions are due, the Dashboard SHALL show how many, apart from due cards, with an action that starts the quiz over the Dashboard and a link to the Q&A page. Without due questions it SHALL NOT mention them.

#### Scenario: Cards and questions are due

- **WHEN** a learner with 5 due cards and 3 due questions opens the Dashboard
- **THEN** it shows one line for the cards, which starts learning, and one for the questions, which starts the quiz

### Requirement: Questions from cards

Questions stored on cards SHALL become questions of the card's skill with their answers and marks, due at once, and SHALL no longer be part of the card. This SHALL happen without the learner doing anything and SHALL NOT create a question twice.

#### Scenario: Card with three questions

- **WHEN** the API starts and a card of the skill Kubernetes holds three questions
- **THEN** Kubernetes has these three questions, and the card keeps its key, description and date
