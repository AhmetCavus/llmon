# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Starting a quiz`
- TO: `### Requirement: Starting to learn`
- FROM: `### Requirement: Colours in the quiz`
- TO: `### Requirement: Colours while learning`

## MODIFIED Requirements

### Requirement: Starting to learn

The learner SHALL be able to start learning in Focus, with the cards of the session or of its skill, and in Materials, with the cards shown there. The mode SHALL be called "Learn", not a quiz. Before it starts they SHALL choose the cards, all or only those due, and which side is hidden: the key, the description, or mixed, where each card hides one side at random.

#### Scenario: Hidden description

- **WHEN** the learner starts learning with the description hidden
- **THEN** each card shows its key in the middle, and the description is not on the page until it is revealed

### Requirement: Answering cards

Learning SHALL show one card at a time in the middle, in random order. A click on the card, Space or Enter SHALL reveal the hidden side. After that the learner SHALL answer "Knew it" or "Again", by click or with the right and left arrow keys. A missed card SHALL come back later in the same round until it is known. The round SHALL end with a result.

#### Scenario: Missed card returns

- **WHEN** the learner answers "Again" on one of three cards and "Knew it" on the others
- **THEN** the missed card is shown again before the round ends

#### Scenario: Result

- **WHEN** every card of the round is known
- **THEN** the result shows how many were known at once and which were missed, and offers to repeat the missed ones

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

- **WHEN** the learner stops after two of five cards
- **THEN** the two answers count and the other three cards are unchanged

### Requirement: Typed cards are not lost

Closing or finishing Focus SHALL store a complete card that was typed but not added. It SHALL NOT drop an incomplete one without asking. Starting to learn or the quiz SHALL keep what was typed.

#### Scenario: Close with a complete card

- **WHEN** the learner has typed a key and a description and closes Focus
- **THEN** the card is stored

#### Scenario: Close with an incomplete card

- **WHEN** the learner has typed only a key and closes Focus
- **THEN** llmon asks before closing

### Requirement: Colours while learning

Card lists and learning SHALL show each card in its colour, and the background SHALL fade to the colour of the card on screen.

#### Scenario: Next card

- **WHEN** a violet card is followed by an amber one
- **THEN** the card is edged in amber and the aurora fades to amber

### Requirement: Due cards on the Dashboard

When cards are due, the Dashboard SHALL show how many, with an action that starts learning over the Dashboard with the due cards chosen, and a link to the Cards page. The number SHALL follow the answers given. Without due cards the Dashboard SHALL NOT mention them.

#### Scenario: Cards are due

- **WHEN** a learner with 5 due cards opens the Dashboard
- **THEN** it says that 5 cards are due, and "Learn" opens with these 5 chosen

#### Scenario: All answered

- **WHEN** the learner answers every due card and leaves
- **THEN** they are back on the Dashboard and the line is gone

#### Scenario: Nothing due

- **WHEN** no card is due
- **THEN** the Dashboard shows no line about cards
