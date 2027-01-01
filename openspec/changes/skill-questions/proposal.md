# Proposal

## Why

Remembering and testing are two things. A card should hold a key and a description, nothing else to fill in. Questions test a skill, not one card: they belong to the skill, wherever they were written.

## What Changes

- Questions and answers ("Q&A") move from cards to skills. Each is a record of its own with a question, answers the learner marks correct or false, and its own dates for repetition.
- Focus offers a Q&A section for the session's skill, and the skill dialog a Q&A step. Materials gets a third page, Q&A.
- The word "quiz" now means the Q&A mode only. It can be started in Focus, in the skill dialog, in Materials and from the Dashboard.
- Recalling cards is called "Learn" ("Lernen"). It works as before, without questions.
- The Dashboard shows due cards and due questions apart.
- Questions already stored on cards become Q&A of the card's skill and are due at once. The cards stay.

Out of scope: questions suggested by the assistant (planned next), pasting questions as a list, pictures, and an exam with time and score.

## Capabilities

### New Capabilities

- `skill-questions`: the learner's questions and answers, where they are kept, and the quiz.

### Modified Capabilities

- `card-questions`: removed; its rules continue in `skill-questions`.
- `learning-cards`: cards without questions; "Learn" instead of "quiz".
- `card-scenes`: the memory line belongs to learning.
- `learning-materials`: a third page.

## Impact

- **Shared, server**: a collection `LlmonQuestion` and `/questions`; `questions` leaves cards. The API moves stored questions once, when it starts.
- **Web**: Focus, skill dialog, Materials, Dashboard, card dialog, EN/DE copy, privacy text.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `card-questions`. Deploy API and web together.
