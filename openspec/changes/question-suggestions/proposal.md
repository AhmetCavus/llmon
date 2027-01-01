# Proposal

## Why

Writing good questions takes time, and believable false answers are the hardest part. Without them the quiz cannot check an answer and the learner has to judge it. The assistant can draft both, as long as the learner decides what is kept.

## What Changes

- **Suggest questions** in the Q&A section of Focus and the Q&A step of the skill dialog: up to 5 questions for the skill, each with marked correct and false answers. The learner may say what they should be about.
- **Suggest false answers** beside a question being written or edited: up to 3, matching the question and its correct answers.
- Every suggestion shows its marks and is accepted one by one. Nothing is stored before that, and accepted ones can be edited like any other.
- llmon has every suggestion answered a second time without its marks and drops those where the two do not agree.
- Questions reach the model only when the learner asks for suggestions. Until now they never did; the privacy text changes with it.

Out of scope: suggestions from notes or cards, judging open answers by the model, sources from the web, suggesting without being asked.

## Capabilities

### New Capabilities

- `question-suggestions`: drafts of questions and false answers, what they are made from and how they are checked.

### Modified Capabilities

- `skill-questions`: questions may be sent to the model when the learner asks for suggestions.

## Impact

- **Shared, server**: contracts and checks for drafts, job kinds `questions` and `false-answers`, `POST /questions/suggestions` and `POST /questions/false-answers`, two prompts and one for the second look.
- **Web**: Focus, skill dialog, question editor, EN/DE copy, privacy text.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `focus-start`. No stored data changes.
