# Spec Delta

## MODIFIED Requirements

### Requirement: Starting a quiz

The learner SHALL be able to start a quiz in Focus, with the cards of the session or of its skill, and in Materials, with the cards shown there. Before it starts they SHALL choose the cards, all or only those due, and which side is hidden: the key, the description, or mixed, where each card hides one side at random. The side SHALL apply to cards without questions and SHALL NOT be asked for when every chosen card has some.

#### Scenario: Hidden description

- **WHEN** the learner starts a quiz with the description hidden
- **THEN** each card without questions shows its key in the middle, and the description is not on the page until it is revealed

#### Scenario: Only cards with questions

- **WHEN** every chosen card has questions
- **THEN** the quiz does not ask which side to hide

### Requirement: Spaced repetition

A new card SHALL be due at once. A due card that is known SHALL be due again after 1 day, then 3, 7, 16 and 35 days, counted from the learner's local date. A card with questions SHALL count as known when each of them was known; until then it SHALL be due the next day. A missed card SHALL be due the next day and start over. Knowing a card that is not due SHALL NOT change when it is due. Each answer SHALL be stored when it is given.

#### Scenario: Known twice

- **WHEN** a new card is known today and known again when it is due tomorrow
- **THEN** it is next due three days after that

#### Scenario: Three questions

- **WHEN** a new card with three questions is answered right on three days in a row
- **THEN** each day asked another question, and after the third the card is due one day later as after a first success

#### Scenario: Missed, then known in the same round

- **WHEN** a card is missed and then known later in the round
- **THEN** it is due tomorrow, and a missed question is asked again then

#### Scenario: Round left early

- **WHEN** the learner closes the quiz after two of five cards
- **THEN** the two answers count and the other three cards are unchanged
