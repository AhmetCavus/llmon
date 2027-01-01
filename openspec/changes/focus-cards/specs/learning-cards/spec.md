# Spec Delta

## Purpose

Cards with a key and a description that a learner writes while working, and a quiz that makes them recall one side from the other, again at growing intervals.

## ADDED Requirements

### Requirement: Learning cards

A card SHALL have a key of up to 200 characters and a description of up to 1,000 characters, both required, and MAY be linked to one of the learner's skills and one of their experience entries. A learner SHALL be able to add, edit and delete cards, up to 2,000. Cards SHALL be visible to their learner only and SHALL NOT be sent to a model or the assistant. Deleting a session, skill or experience entry SHALL keep its cards without that link.

#### Scenario: Card linked to an experience

- **WHEN** the learner adds the card "Helm chart" with a description and the experience entry "DevOps Engineer · Contoso"
- **THEN** the card is kept with that link and shows the entry's name

#### Scenario: Experience deleted

- **WHEN** the learner deletes that experience entry
- **THEN** the card stays without an experience

#### Scenario: Foreign link

- **WHEN** a request links a card to another learner's skill, session or experience entry
- **THEN** nothing is stored

### Requirement: Cards in Focus

Focus SHALL list the cards of its session and let the learner add more. A card added there SHALL belong to the session and its skill. Enter in the key field SHALL go to the description, and Enter in the description SHALL add the card and return to an empty key field.

#### Scenario: Several cards in a row

- **WHEN** the learner types a key, Enter, a description, Enter
- **THEN** the card is in the list and the next key can be typed at once

### Requirement: Pasting several cards

Pasting several lines into the key field SHALL add one card for each line that has a key and a description separated by a tab, a dash between spaces or a colon. Other lines SHALL stay in the field.

#### Scenario: Pasted list

- **WHEN** the learner pastes three lines "Pod – smallest unit", "Node: a machine" and "just a word"
- **THEN** two cards are added and "just a word" stays in the key field

### Requirement: Typed cards are not lost

Closing or finishing Focus SHALL store a complete card that was typed but not added. It SHALL NOT drop an incomplete one without asking. Opening the quiz SHALL keep what was typed.

#### Scenario: Close with a complete card

- **WHEN** the learner has typed a key and a description and closes Focus
- **THEN** the card is stored

#### Scenario: Close with an incomplete card

- **WHEN** the learner has typed only a key and closes Focus
- **THEN** llmon asks before closing

### Requirement: Starting a quiz

The learner SHALL be able to start a quiz in Focus, with the cards of the session or of its skill, and in Materials, with the cards shown there. Before it starts they SHALL choose the cards, all or only those due, and which side is hidden: the key, the description, or mixed, where each card hides one side at random.

#### Scenario: Hidden description

- **WHEN** the learner starts a quiz with the description hidden
- **THEN** each card shows its key in the middle, and the description is not on the page until it is revealed

### Requirement: Answering cards

The quiz SHALL show one card at a time in the middle, in random order. A click on the card, Space or Enter SHALL reveal the hidden side. After that the learner SHALL answer "Knew it" or "Again", by click or with the right and left arrow keys. A missed card SHALL come back later in the same round until it is known. The round SHALL end with a result.

#### Scenario: Missed card returns

- **WHEN** the learner answers "Again" on one of three cards and "Knew it" on the others
- **THEN** the missed card is shown again before the round ends

#### Scenario: Result

- **WHEN** every card of the round is known
- **THEN** the quiz shows how many were known at once and which were missed, and offers to repeat the missed ones

#### Scenario: No answer before revealing

- **WHEN** the learner presses an arrow key before the card is revealed
- **THEN** nothing is answered

### Requirement: Spaced repetition

A new card SHALL be due at once. A due card that is known SHALL be due again after 1 day, then 3, 7, 16 and 35 days, counted from the learner's local date. A missed card SHALL be due the next day and start over. Knowing a card that is not due SHALL NOT change when it is due. Each answer SHALL be stored when it is given.

#### Scenario: Known twice

- **WHEN** a new card is known today and known again when it is due tomorrow
- **THEN** it is next due three days after that

#### Scenario: Missed, then known in the same round

- **WHEN** a card is missed and then known later in the round
- **THEN** it is due tomorrow

#### Scenario: Round left early

- **WHEN** the learner closes the quiz after two of five cards
- **THEN** the two answers count and the other three cards are unchanged
