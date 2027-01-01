# Spec Delta

## Purpose

Questions with correct and false answers on a learning card, which the quiz asks and checks.

## ADDED Requirements

### Requirement: Questions of a card

A card SHALL be able to have up to 100 questions of up to 500 characters, each with 1 to 20 answers of up to 300 characters. The learner SHALL mark each answer correct or false, and at least one SHALL be correct. They SHALL be able to add, change and remove questions and answers. Lists SHALL show how many questions a card has. Questions SHALL NOT be sent to a model.

#### Scenario: Several correct answers

- **WHEN** the learner adds a question with four answers and marks two of them correct
- **THEN** the card is saved with that question and both marks

#### Scenario: No correct answer

- **WHEN** the learner saves a question whose answers are all false
- **THEN** nothing is stored, and the dialog opens that question and says what is missing

#### Scenario: Empty rows

- **WHEN** the learner leaves an added answer empty and saves
- **THEN** the card is saved without that answer

#### Scenario: Card saved elsewhere

- **WHEN** a card with questions is saved by a request that does not mention them
- **THEN** the questions stay

### Requirement: Questions in the quiz

The quiz SHALL ask a card with questions one of them instead of showing its key or description. When the card is due, missed questions SHALL come first, then those not yet asked. A question SHALL come back unchanged when it is missed in the round. The key, the description and which answers are correct SHALL NOT be on the page before the question is answered.

#### Scenario: New question first

- **WHEN** a due card has one known question and one that was never asked
- **THEN** the quiz asks the one that was never asked

#### Scenario: Card without questions

- **WHEN** a round holds cards with and without questions
- **THEN** those without show their key or description as before

### Requirement: Checked answers

For a question with a false answer the quiz SHALL show all answers in random order, SHALL say when several are correct, and SHALL let the learner pick and check by pointer and by keyboard. It SHALL count as known only when every correct answer and no false one was picked. Then the quiz SHALL mark the correct answers and the wrong picks, not by colour alone, show key and description, and store the result.

#### Scenario: One correct answer missing

- **WHEN** two answers are correct and the learner picks only one of them
- **THEN** the question counts as missed and the other correct answer is marked

#### Scenario: Left after the check

- **WHEN** the learner checks an answer and closes the quiz on the explanation
- **THEN** the result is stored

### Requirement: Open questions

A question whose answers are all correct SHALL be asked without them. On request the quiz SHALL show the answers, key and description, and the learner SHALL say whether they knew it.

#### Scenario: Open question

- **WHEN** a question has one answer, marked correct
- **THEN** the quiz shows only the question until the learner reveals the answer, and then offers "Knew it" and "Again"
