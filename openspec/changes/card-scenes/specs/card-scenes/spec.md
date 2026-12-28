# Spec Delta

## Purpose

Memory lines: a comparison with something familiar that makes a learning card easier to recall.

## ADDED Requirements

### Requirement: Memory line

A card SHALL be able to have one memory line of up to 120 characters. The learner SHALL be able to write, change and remove it without a model. Card lists SHALL show it.

#### Scenario: Own line without a model

- **WHEN** no model is available and the learner writes "Peas in one pod share everything"
- **THEN** the card is saved with that line

#### Scenario: Card changed elsewhere

- **WHEN** a card with a memory line is saved by a request that does not mention the line
- **THEN** the line stays

### Requirement: Suggested lines

On request llmon SHALL suggest up to 3 memory lines for the card in the dialog, also before it is saved. A suggestion SHALL change the card only when the learner chooses it and saves the card, and it SHALL stay editable. Suggestions that are not chosen SHALL NOT be stored.

#### Scenario: Choose and reword

- **WHEN** the learner chooses the second of three ideas, rewords it and saves
- **THEN** the card has the learner's wording, and the other ideas are gone

#### Scenario: No usable idea

- **WHEN** the model's answer has no usable idea
- **THEN** llmon says so and the card stays as it is

### Requirement: What the model receives

A request for suggestions SHALL send only the card's key and description and the name of its skill, as data between tags. The dialog SHALL say so beside the button before it is pressed. Nothing about a card SHALL be sent without that request.

#### Scenario: Only this card

- **WHEN** a learner with 50 cards asks for ideas for one of them
- **THEN** the model receives that card's key, description and skill name and nothing about the others

### Requirement: Memory line in the quiz

The quiz SHALL show a card's memory line together with the revealed side. Before that it SHALL offer a hint on cards that have a line, which shows the line without the hidden side. Using a hint SHALL NOT change when the card is due.

#### Scenario: Hint

- **WHEN** the learner asks for a hint
- **THEN** the memory line appears and the hidden side stays hidden until it is revealed

#### Scenario: Not given away

- **WHEN** a card with a memory line is shown and nothing was asked for yet
- **THEN** neither the hidden side nor the line is on the page
