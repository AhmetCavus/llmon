# Spec Delta

## REMOVED Requirements

### Requirement: Questions of a card

**Reason**: questions belong to a skill, not to a card.
**Migration**: they become questions of the card's skill, see `skill-questions`.

### Requirement: Questions in the quiz

**Reason**: every question has its own date, so none is chosen for a card.
**Migration**: the quiz in `skill-questions` asks all questions chosen.

### Requirement: Checked answers

**Reason**: moved.
**Migration**: the same rule is part of `skill-questions`.

### Requirement: Open questions

**Reason**: moved.
**Migration**: the same rule is part of `skill-questions`.
