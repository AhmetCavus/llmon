# Proposal

## Why

A card is two texts. Words together with a picture that carries their meaning are easier to recall than words alone, and an image idea of one's own sticks best. llmon can help to find one.

## What Changes

- A card can have a memory scene: one line, such as "Peas in one pod share everything", and a small, calmly moving picture drawn for this card by llmon's assistant.
- "Suggest a picture" asks the model for up to 3 ideas for this card. The learner picks one, or writes an idea of their own and has it drawn. A line without a picture needs no model.
- In the quiz the scene appears with the answer, or before it when the learner asks for a hint.
- **Changed promise:** cards were never sent to the model. Now one card's key, description and skill name, and the learner's own idea if they wrote one, are sent when the learner asks for a picture, and only then. The privacy text says so.

Out of scope: generated photos or paintings, a sound per card, scenes for many cards at once, the assistant reading cards, and comparing recall with and without a scene.

## Capabilities

### New Capabilities

- `card-scenes`: the memory line and picture of a card.

### Modified Capabilities

- `learning-cards`: a card may be sent to the model on request.

## Impact

- **Shared, server**: scene contract and rules, `scene` on cards, job kind `card-scene` with its prompt. No migration.
- **Web**: rendering of drawings, a scene part in the card dialog, the quiz, EN/DE copy, privacy text.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `card-colors`. Deploy API and web together.
