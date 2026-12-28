# Proposal

## Why

Cards all look the same. A colour groups them at a glance and gives the quiz some life.

## What Changes

- A card has a colour, one of the ten goal colours. By default it follows the colour of its skill; the learner can choose another one in Focus and in the card dialog.
- Lists and the quiz show cards in their colour, and the aurora behind the quiz takes on the colour of the card on screen.

Out of scope: colours for experience entries, which have none today, and filtering by colour.

## Capabilities

### Modified Capabilities

- `learning-cards`: colours.

## Impact

- **Shared, server**: `color` on cards, no migration.
- **Web**: `ColorPicker` (taken out of the skill dialog), card form, dialog, list and quiz, EN/DE copy, privacy text.
- **Order**: builds on `focus-atmosphere`. Deploy API and web together.
