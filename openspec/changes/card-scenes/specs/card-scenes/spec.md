# Spec Delta

## Purpose

Memory scenes: a line and a simple picture drawn for the card that translate a learning card into something familiar, so it is easier to recall.

## ADDED Requirements

### Requirement: Memory scene

A card SHALL be able to have one memory scene: a line of up to 120 characters and optionally a drawing. The drawing SHALL be made for that card from simple shapes in the card's colour, with a calm motion. The learner SHALL be able to write and change the line, remove the drawing and remove the scene without a model.

#### Scenario: Line without a model

- **WHEN** no model is available and the learner writes "Peas in one pod share everything"
- **THEN** the card is saved with that line and without a drawing

#### Scenario: Colour follows

- **WHEN** the learner changes the card's colour from violet to amber
- **THEN** its drawing turns amber

### Requirement: Drawings are data

llmon SHALL accept a drawing only as a limited list of known shapes with numbers, colour roles and known motions, and SHALL create the picture itself. It SHALL NOT show markup, text, links, styles or images from a model. Invalid shapes SHALL be left out, and a drawing without enough valid shapes SHALL be dropped.

#### Scenario: Markup in an answer

- **WHEN** a path in the model's answer contains anything but drawing commands and numbers
- **THEN** that shape is left out and nothing of it reaches the page

### Requirement: Suggested scenes

On request llmon SHALL suggest up to 3 scenes with drawings for the card in the dialog, also before it is saved. The learner SHALL be able to have a line of their own drawn and to ask for a change to a drawing in up to 200 characters. A suggestion SHALL change the card only when the learner chooses it and saves the card. Suggestions that are not chosen and the learner's wishes SHALL NOT be stored.

#### Scenario: Choose one

- **WHEN** the learner chooses the second of three ideas, rewords its line and saves
- **THEN** the card has that drawing with the learner's wording, and the other ideas are gone

#### Scenario: Own idea

- **WHEN** the learner writes "Peas in one pod share everything" and asks for a drawing
- **THEN** llmon suggests drawings of that line and keeps the learner's wording

#### Scenario: No usable idea

- **WHEN** the model's answer has no usable idea
- **THEN** llmon says so and the card stays as it is

### Requirement: What the model receives

A request for suggestions SHALL send only the card's key and description, the name of its skill, and the learner's own line or wish with the drawing it is about, as data between tags. The dialog SHALL say so beside the button before it is pressed. Nothing about a card SHALL be sent without that request.

#### Scenario: Only this card

- **WHEN** a learner with 50 cards asks for a picture for one of them
- **THEN** the model receives that card's key, description and skill name, and the learner's wish if there is one, and nothing about the others

### Requirement: Scene in the quiz

The quiz SHALL show a card's scene together with the revealed side. Before that it SHALL offer a hint on cards that have a scene, which shows the scene without the hidden side. Using a hint SHALL NOT change when the card is due. The scene SHALL hold still when the motion is off.

#### Scenario: Hint

- **WHEN** the learner asks for a hint on a card with a scene
- **THEN** the scene appears and the hidden side stays hidden until it is revealed

#### Scenario: Not given away

- **WHEN** a card with a scene is shown and nothing was asked for yet
- **THEN** neither the hidden side nor the scene is on the page
