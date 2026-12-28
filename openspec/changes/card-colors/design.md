# Design

## Context

Skills carry one of `SKILL_COLORS`, shown through the `--goal-*` tokens. Experience entries have no colour. A card can name a skill, an experience entry, both or none.

## Goals / Non-Goals

**Goals:** a sensible colour without any work. **Non-Goals:** a second palette.

## Decisions

**`null` means "as its skill".** The colour is stored only when the learner chooses one, so a card follows its skill when that changes. `cardColor` decides: own colour, else the skill's, else none (neutral). Copying the skill's colour into each card would leave old cards behind.

**The default comes from the skill,** not from the experience entry, because only skills have a colour. If entries get one, `cardColor` is the one place to add it.

**The chosen colour stays for the next card** in Focus, like the experience entry.

**The quiz tells its stage which card is shown,** so the aurora fades to that colour. After the quiz it returns to the goal's.

## Risks / Trade-offs

- [Colour alone says nothing to some learners] → It is decoration; the skill and entry stay as text, and each swatch has a name.
