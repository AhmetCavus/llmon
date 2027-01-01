# Spec Delta

## ADDED Requirements

### Requirement: Due cards on the Dashboard

When cards are due, the Dashboard SHALL show how many, with an action that starts the quiz over the Dashboard with the due cards chosen, and a link to the Cards page. The number SHALL follow the answers given. Without due cards the Dashboard SHALL NOT mention them.

#### Scenario: Cards are due

- **WHEN** a learner with 5 due cards opens the Dashboard
- **THEN** it says that 5 cards are due, and "Start quiz" opens the quiz with these 5 chosen

#### Scenario: All answered

- **WHEN** the learner answers every due card and leaves the quiz
- **THEN** they are back on the Dashboard and the line is gone

#### Scenario: Nothing due

- **WHEN** no card is due
- **THEN** the Dashboard shows no line about cards
