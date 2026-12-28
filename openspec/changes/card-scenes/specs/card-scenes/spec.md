# Spec Delta

## Purpose

Memory scenes: a line and a simple picture that translate a learning card into something familiar, so it is easier to recall.

## ADDED Requirements

### Requirement: Memory scene

A card SHALL be able to have one memory scene: a line of up to 120 characters and optionally a picture of 1 to 4 parts from llmon's symbols, with an arrangement and a calm motion. llmon SHALL draw the picture itself in the card's colour and SHALL NOT show markup or images from a model. The learner SHALL be able to write the line, choose the symbols, the arrangement and the motion, and remove the scene, without a model.

#### Scenario: Own scene without a model

- **WHEN** no model is available and the learner writes "Peas in one pod share everything" and chooses the pod symbol
- **THEN** the card is saved with that line and picture

#### Scenario: Line only

- **WHEN** the learner saves a scene with a line and no symbol
- **THEN** the card shows the line without a picture

### Requirement: Suggested scenes

On request llmon SHALL suggest up to 3 scenes for the card in the dialog, also before it is saved. It SHALL show only scenes made of its own symbols and within the limits. A suggestion SHALL change the card only when the learner chooses it and saves the card, and it SHALL stay editable. Suggestions that are not chosen SHALL NOT be stored.

#### Scenario: Choose and change

- **WHEN** the learner chooses the second of three ideas, rewords its line and saves
- **THEN** the card has that picture with the learner's wording, and the other ideas are gone

#### Scenario: Unknown symbol

- **WHEN** the model answers with a symbol llmon does not have
- **THEN** that part is left out, and an idea without any part left shows only its line

#### Scenario: No usable idea

- **WHEN** the model's answer has no usable idea
- **THEN** llmon says so and the card stays as it is

### Requirement: What the model receives

A request for suggestions SHALL send only the card's key and description and the name of its skill, as data between tags. The dialog SHALL say so beside the button before it is pressed. Nothing about a card SHALL be sent without that request.

#### Scenario: Only this card

- **WHEN** a learner with 50 cards asks for a picture for one of them
- **THEN** the model receives that card's key, description and skill name and nothing about the others

### Requirement: Scene in the quiz

The quiz SHALL show a card's scene together with the revealed side. Before that it SHALL offer a hint on cards that have a scene, which shows the scene without the hidden side. Using a hint SHALL NOT change when the card is due. The scene SHALL hold still when the motion is off.

#### Scenario: Hint

- **WHEN** the learner asks for a hint on a card with a scene
- **THEN** the scene appears and the hidden side stays hidden until it is revealed

#### Scenario: Not given away

- **WHEN** a card with a scene is shown and nothing was asked for yet
- **THEN** neither the hidden side nor the scene is on the page
