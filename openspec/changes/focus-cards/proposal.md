# Proposal

## Why

Focus lets a learner write notes, but nothing in llmon makes them recall what they wrote. Reading notes again feels like learning and mostly is not; retrieving an answer before seeing it, and again some days later, is what keeps it.

## What Changes

- **Learning cards.** A card has a key, a description and optionally an experience entry where the learner used it. Cards made in Focus belong to the session and its skill. There can be as many as the learner wants, up to a high limit.
- **Fast entry.** Key, Enter, description, Enter, and the next card can be typed. Pasting several `key – description` lines adds a card for each.
- **Quiz.** In Focus and in Materials the learner chooses the cards and which side to hide: the key, the description, or a mix. One card at a time stands in the middle; a click or Space reveals the hidden side, then the learner says "Knew it" or "Again". Missed cards come back in the same round, and a result closes it.
- **Spaced repetition.** A known card is due again after 1, 3, 7, 16 and 35 days, a missed one the next day.
- **Cards in Materials.** A second page of Materials lists all cards, filtered by skill, with how many are due.

Out of scope: cards suggested by the model (a later change, from skill documentation only), pictures on cards, importing files, a reminder outside Materials, and quiz figures in Progress.

## Capabilities

### New Capabilities

- `learning-cards`: cards, the quiz and when a card is due.

### Modified Capabilities

- `learning-materials`: the Materials view shows notes and cards.

## Impact

- **Shared**: new `cards.ts` (contracts, paste parsing, schedule, quiz round), API client, EN/DE copy including the privacy text.
- **Server**: new `LlmonCard` collection and `cards/` feature; deleting a session, skill or experience entry unlinks its cards.
- **Web**: `components/cards/`, `FocusScreen`, `MaterialsPage`, router, `app.css`.
- **Docs**: `AGENTS.md`, `README.md`.
- **Order**: builds on `focus-aurora`. No new dependency and no migration.
