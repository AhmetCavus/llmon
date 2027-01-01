# Question suggestions

## Purpose

Drafts of questions and false answers that the learner can ask for and accept one by one.

## ADDED Requirements

### Requirement: Suggested questions

Focus and the skill dialog SHALL let the learner ask for questions for the skill, optionally saying in up to 200 characters what they should be about. llmon SHALL offer at most 5, each with at least one correct and two false answers and with all marks visible. It SHALL leave out questions the skill already has.

#### Scenario: Suggested in Focus

- **WHEN** the learner asks for questions about "network policies" in the focus of Kubernetes
- **THEN** up to five questions show with their correct and false answers marked, and none is stored

#### Scenario: Nothing usable

- **WHEN** no suggestion passes the checks
- **THEN** llmon says so and offers to try again

### Requirement: Suggested false answers

The question editor SHALL let the learner ask for false answers once the question has a text and a correct answer. llmon SHALL offer at most 3 that differ from the answers already there, in the language of the question.

#### Scenario: Open question becomes checkable

- **WHEN** a question has one correct answer and the learner accepts two suggested false answers
- **THEN** the question has three answers and the quiz checks it

#### Scenario: Question not ready

- **WHEN** the question has no correct answer yet
- **THEN** false answers cannot be asked for, and the editor says what is missing

### Requirement: Second look

Before suggestions are shown, the answers SHALL be judged a second time without their marks. A suggested question SHALL be shown only when both judgements agree on every answer, a suggested false answer only when both call it false. Suggestions SHALL say that they can be wrong and need checking.

#### Scenario: Disagreement

- **WHEN** the second judgement calls an answer correct that was marked false
- **THEN** that question is not shown

### Requirement: The learner decides

Nothing suggested SHALL be stored before the learner accepts it. In Focus an accepted question SHALL be stored at once; in the skill dialog it SHALL be stored with the skill. An accepted false answer SHALL be stored with its question. Accepted suggestions SHALL be editable like any other question.

#### Scenario: Dialog closed

- **WHEN** the learner accepts two questions in the skill dialog and closes it without saving
- **THEN** neither is stored

#### Scenario: Storing fails in Focus

- **WHEN** an accepted question cannot be stored
- **THEN** it stays among the suggestions and llmon says why

### Requirement: What the model gets

For questions, llmon SHALL send only the skill's name, other names, levels and outcome, the learner's topic, fitting passages of the skill's documentation and the texts of the skill's questions. For false answers, it SHALL send only the question, its answers and the skill's name. It SHALL send them only when the learner asks. Topic, prompts and answers SHALL be neither stored nor logged.

#### Scenario: Only on request

- **WHEN** the learner adds questions and takes the quiz without asking for suggestions
- **THEN** nothing about the questions reaches the model

#### Scenario: Without a model

- **WHEN** no model is available
- **THEN** both actions are disabled with the reason, and writing questions works as before

#### Scenario: Foreign skill

- **WHEN** a request names another learner's skill
- **THEN** it is refused and nothing reaches the model
