# Proposal

## Why

Recalling a description from its key is weaker practice than answering a question, and an exam asks questions. The learner also grades themselves today; with answers marked correct or false, llmon can check them.

## What Changes

- A card can have questions, each with answers the learner marks correct or false. There is no limit in normal use; 100 questions per card and 20 answers per question protect the data.
- The quiz asks such a card one of its questions instead of showing the key or description. The learner picks answers and llmon checks them: right means all correct ones and no false one. Key and description follow as the explanation.
- A question with only correct answers is an open one: think, reveal, say whether you knew it.
- Each round asks one question per card, first those missed or not asked yet. A card with several questions is due daily until each was known, then after the usual growing intervals.
- The card dialog gets steps: Card, Questions, Links.

Cards without questions stay as they are, and key and description stay required.

Out of scope: questions suggested by the assistant (planned next), pasting questions as a list, and pictures in questions.

## Capabilities

### New Capabilities

- `card-questions`: questions and answers of a card, and how the quiz asks and checks them.

### Modified Capabilities

- `learning-cards`: the quiz setup, answering and schedule for cards with questions.

## Impact

- **Shared, server**: `questions` on cards, `questionId` on a quiz answer. No migration; a larger body limit for `/cards`.
- **Web**: card dialog, card list, quiz, EN/DE copy, privacy text.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `focus-themes`. Deploy API and web together.
