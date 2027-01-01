# Spec Delta

## ADDED Requirements

### Requirement: Card colours

A card SHALL have the colour of its skill unless the learner chooses one of the ten goal colours for it. A card with neither SHALL look neutral. The learner SHALL be able to choose a colour when adding a card in Focus or Materials and when editing one, and to go back to the skill's colour. In Focus the chosen colour SHALL stay for the next card.

#### Scenario: Default

- **WHEN** a learner adds a card in the focus of a session whose skill is violet
- **THEN** the card is violet, and turns coral when the skill's colour is changed to coral

#### Scenario: Own colour

- **WHEN** the learner chooses amber for a card
- **THEN** it stays amber whatever colour its skill has

### Requirement: Colours in the quiz

Card lists and the quiz SHALL show each card in its colour, and the aurora behind the quiz SHALL fade to the colour of the card on screen.

#### Scenario: Next card

- **WHEN** a violet card is followed by an amber one
- **THEN** the card is edged in amber and the aurora fades to amber
