# Proposal

## Why

Spaced repetition works only when the learner sees that cards are due. Today that number is on the Cards page of Materials, which nobody opens without a reason.

## What Changes

- The Dashboard shows a line with the number of due cards and starts the quiz from there. Without due cards there is no line.

Out of scope: reminders by mail, a badge in the navigation, and due cards in Progress.

## Capabilities

### Modified Capabilities

- `learning-cards`: due cards are shown on the Dashboard.

## Impact

- **Web**: `components/cards/DueCards.tsx`, `DashboardPage`, EN/DE copy.
- **Docs**: `AGENTS.md`.
- **Order**: builds on `focus-cards`. No change to the API or stored data.
