# Proposal

## Why

A card is two texts. A comparison with something familiar makes an abstract one easier to recall, and one's own idea sticks best. llmon can help to find one.

## What Changes

- A card can have a memory line, such as "Peas in one pod share everything". The learner writes it, or asks llmon's assistant for up to 3 ideas and picks and rewords one.
- In the quiz the line appears with the answer, or before it when the learner asks for a hint.
- **Changed promise:** cards were never sent to the model. Now one card's key, description and skill name are sent when the learner presses "Suggest ideas", and only then. The privacy text says so.

Out of scope: a drawing for the line. A trial with ten cards gave 14 of 18 usable drawings, of which about 4 were worth keeping, while most lines were good. It is repeated when the assistant's agent has subagents; its rules and prompts are kept on the branch `feat/card-drawings`. Also out: a sound per card, lines for many cards at once, and cards in conversations with the assistant.

## Capabilities

### New Capabilities

- `card-scenes`: the memory line of a card.

### Modified Capabilities

- `learning-cards`: a card may be sent to the model on request.

## Impact

- **Shared, server**: `scene` on cards, job kind `card-scene` with its prompt. No migration.
- **Web**: a memory line in the card dialog, lists and the quiz, EN/DE copy, privacy text.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `card-colors`. Deploy API and web together.
