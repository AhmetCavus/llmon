# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Memory line in the quiz`
- TO: `### Requirement: Memory line while learning`

## MODIFIED Requirements

### Requirement: Memory line while learning

Learning SHALL show a card's memory line together with the revealed side. Before that it SHALL offer a hint on cards that have a line, which shows the line without the hidden side. Using a hint SHALL NOT change when the card is due.

#### Scenario: Hint

- **WHEN** the learner asks for a hint
- **THEN** the memory line appears and the hidden side stays hidden until it is revealed

#### Scenario: Not given away

- **WHEN** a card with a memory line is shown and nothing was asked for yet
- **THEN** neither the hidden side nor the line is on the page
